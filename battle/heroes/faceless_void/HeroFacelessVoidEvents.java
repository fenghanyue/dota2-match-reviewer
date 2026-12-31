package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;

/** Match-local evidence and event handlers for faceless_void. */
final class HeroFacelessVoidEvents {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattlePositions actors;
  private final BattleStatusInput tablesIn;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleParticles effects;
  private final BattleRegions areaRows;
  private final BattleIntervals intervals;
  private final BattleMotionIndex forceIndex;
  private final BattleUnitEvents unitFilters;

  static void install(BattleRegistry registry) {
    new HeroFacelessVoidEvents(registry);
  }

  private HeroFacelessVoidEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    actors = registry.require(BattlePositions.class);
    tablesIn = registry.require(BattleStatusInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    effects = registry.require(BattleParticles.class);
    areaRows = registry.require(BattleRegions.class);
    intervals = registry.require(BattleIntervals.class);
    forceIndex = registry.require(BattleMotionIndex.class);
    unitFilters = registry.require(BattleUnitEvents.class);
    registry.require(BattleTableEvents.class).motionClosed.on("faceless_void", this::motionClosed);
    registry.require(BattleCycle.class).reset.on("faceless_void", 0, this::reset);
    registry.require(BattleModifierEvents.class).move.on("faceless_void", this::move);
    registry.require(BattleUnitEvents.class).hidden.on("faceless_void", this::hidden);
    registry.require(BattleModifierEvents.class).carrier.on("faceless_void", this::carrier);
    registry.require(BattleModifierEvents.class).unit.on("faceless_void", this::unit);
    registry.require(BattleControllerEvents.class).sampled.on("faceless_void", 0, this::sampled);
    registry.require(BattleControllerEvents.class).ended.on("faceless_void", this::ended);
  }

  private final Map<Integer, Point> reverseEnds = new HashMap<>();

  private void motionClosed(Modifier old, Motion motion) {
    if (motion != null && "faceless_void_time_walk_reverse".equals(motion.cast().key())) {
      Point point = position(input.entity(old.parent()));
      if (point != null) reverseEnds.put(old.serial(), point);
    }
  }

  private void reset() {
    reverseEnds.clear();
  }

  private void move(Modifier m, int tick, int j, Cast c) throws IOException {
    if (c.source() != m.caster() || m.isAura() || !rules.enabled(c.key())) return;
    boolean push =
        BattleRules.push(c.key())
            && input.now - c.time() < 300
            && (c.target() == m.parent() || c.source() == m.parent())
            && BattleRules.motion(m.name());
    boolean reverse =
        "faceless_void_time_walk_reverse".equals(c.key())
            && "faceless_void".equals(game.heroName(j))
            && c.tick() == tick
            && c.source() == m.parent()
            && c.ability() == m.ability()
            && m.name().equals("modifier_faceless_void_time_walk");
    Point startPos = actors.previous[j];
    if ((push || reverse) && startPos != null) {
      Point origin = startPos, requested = null;
      if (reverse) {
        // CP0 corroborates the last observed location before
        // this return; CP1 is a goal, never an observed end.
        for (Particle p : effects.particles.values())
          if (p.age == 0
              && p.caster == c.source()
              && p.name.equals("faceless_void_time_walk_preimage")
              && origin.near(p.origin)) {
            if (requested != null && !requested.near(p.end)) {
              requested = null;
              break;
            }
            requested = p.end;
          }
      }
      forceIndex.forced.put(
          m.serial(),
          new Motion(
              c,
              j,
              reverse ? Math.max(input.now, c.time()) : c.time(),
              origin,
              input.mask(game.hero(j)),
              requested));
    }
  }

  private boolean hidden(Modifier m, int tick) throws IOException {
    // The caster speed aura has its own co-located parent. Only the
    // freeze aura's parent corresponds to the public boundary.
    if (m.name().equals("modifier_faceless_void_chronosphere_selfbuff")) return true;
    return false;
  }

  private void carrier(Modifier m, int tick, int j, Cast c, String ability) throws IOException {
    // The modifier's parent must be a selected hero. Do not count
    // illusions, wards, bears or the caster merely standing inside.
    String toggle = m.caster() == m.parent() && !m.isAura() ? rules.toggleSource(m.name()) : null;
    boolean switched =
        toggle != null
            && toggle.equals(input.spell(input.entity(m.ability())))
            && (tick == game.startTick()
                || c != null
                    && c.tick() == tick
                    && c.source() == m.parent()
                    && (c.flags() & 24) == 8
                    && toggle.equals(c.key()));
    if (switched
        || (m.name().equals("modifier_faceless_void_timelock_freeze")
            && "faceless_void_time_lock".equals(ability))
        || BattleRules.control(m.name())
        || m.isAura() && good(m.aura())
        || m.name().equals("modifier_stunned")
        || m.name().equals("modifier_teleporting")
        || m.name().contains("silence")
        || m.name().endsWith("_root")
        || m.name().endsWith("_hex")
        || m.name().endsWith("_black_king_bar_immune")
        || m.name().endsWith("_active")
        || (c != null
            && c.source() == m.parent()
            && c.source() == m.caster()
            && rules.selfBuff(c.key(), m.name()))) {
      Object[] row =
          a(
              input.now,
              j,
              journal.key(m.name()),
              input.slot(m.caster()),
              m.aura(),
              m.serial(),
              m.parent(),
              m.caster(),
              journal.key(ability),
              -1,
              m.duration(),
              m.ability());
      journal.add(journal.links, row);
      intervals.heroEffects.put(m.serial(), row);
    }
  }

  private void unit(Modifier m, int tick, Cast c, Entity parent, String unit) throws IOException {
    if (c == null || c.source() != m.caster() || input.now - c.time() > 4500) return;
    boolean thinker =
        "npc_dota_thinker".equals(unit)
            || (unit == null
                && m.name().endsWith("_thinker")
                && BattleRules.sameCast(c.key(), m.name()));
    if (!thinker) {
      // An inherited buff can be attached before the summon's own
      // creation callback. It must never claim the unit's lifetime.
      String specific = input.definition(parent);
      if (BattleRules.ward(specific) || unitFilters.distinct(specific)) return;
      String creator = rules.summon(unit, specific);
      if (creator != null
          ? !creator.equals(c.key())
          : !BattleRules.mapObject(c.key(), unit, m.name())) return;
      if (handle(game.reference(parent, "m_hOwnerEntity")) != m.caster()) return;
    }
    // The last few units of a short throw are still in flight.
    int start = Math.abs(c.time() - input.now) <= 70 ? c.time() : input.now;
    Area old = areaRows.active.get(m.parent());
    if (old != null) {
      if (old.cast == c && m.name().equals("modifier_kill") && m.duration() > 0)
        old.normal = m.duration();
      return;
    }
    int evidence = BattleRules.ENTITY;
    if (!thinker) evidence |= BattleRules.SUMMON;
    // Unit-bound objects live until their own removal. Auxiliary
    // modifiers (e.g. health pips) need not live for the whole spell.
    int serial = thinker ? m.serial() : 0;
    if (rules.auxiliary(c.key(), m.name())) return;
    Area z = areaRows.begin(c, m.parent(), serial, start, m.duration(), position(parent), evidence);
    areaRows.active.put(m.parent(), z);
  }

  private void sampled() {
    reverseEnds.clear();
  }

  private boolean ended(int serial, Motion m, int tick) throws IOException {
    boolean ended = tablesIn.endedMods.contains(serial);
    int end = input.now;
    if (!ended && input.now - m.start() < 6000) return false;
    Entity hero = game.hero(m.target());
    Point p = position(hero);
    if ("faceless_void_time_walk_reverse".equals(m.cast().key())) {
      if (handle(hero) != m.cast().source() || integer(n(hero, "m_iHealth"), 0) <= 0) return true;
      Point terminal = reverseEnds.get(serial);
      // The removal packet can contain a normal movement step.
      // Prefer the actual return destination before that step
      // when either snapshot independently matches its particle.
      if (actors.previous[m.target()] != null && actors.previous[m.target()].near(m.requested()))
        p = actors.previous[m.target()];
      else if (terminal != null && (p == null || !p.near(m.requested()))) p = terminal;
    }
    if (p == null || m.from().distance(p) < 1 || !tablesIn.endedMods.contains(serial)) return true;
    journal.add(
        journal.moves,
        m.start(),
        input.now,
        m.cast().id(),
        m.target(),
        x(m.from()),
        y(m.from()),
        x(p),
        y(p),
        m.visibility() & input.mask(hero));
    return true;
  }
}
