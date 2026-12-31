package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;

/** Match-local evidence and event handlers for morphling. */
final class HeroMorphlingEvents {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattlePositions actors;
  private final BattleCastIndex castIndex;
  private final BattleStatusInput tablesIn;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleRegions areaRows;
  private final BattleIntervals intervals;
  private final BattleMotionIndex forceIndex;
  private final BattleAttributes traits;
  private final BattleUnitEvents unitFilters;

  static void install(BattleRegistry registry) {
    new HeroMorphlingEvents(registry);
  }

  private HeroMorphlingEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    actors = registry.require(BattlePositions.class);
    castIndex = registry.require(BattleCastIndex.class);
    tablesIn = registry.require(BattleStatusInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    areaRows = registry.require(BattleRegions.class);
    intervals = registry.require(BattleIntervals.class);
    forceIndex = registry.require(BattleMotionIndex.class);
    traits = registry.require(BattleAttributes.class);
    unitFilters = registry.require(BattleUnitEvents.class);
    registry.require(BattleModifierEvents.class).consume.on("morphling", 440, this::consume);
    registry.require(BattleModifierEvents.class).carrier.on("morphling", this::carrier);
    registry.require(BattleModifierEvents.class).unit.on("morphling", this::unit);
    registry.require(BattleControllerEvents.class).ended.on("morphling", this::ended);
  }

  private static final String MORPH = "morphling_replicate",
      WAVE = "morphling_waveform",
      ADAPTIVE = "morphling_adaptive_strike_agi";

  private boolean morphlingState(Modifier m, int j, Cast c) throws IOException {
    if (c == null || m.isAura() || c.slot() < 0) return false;
    if (!"morphling".equals(game.heroName(c.slot()))
        && !(traits.stolenCast(c)
            && c.ability() == m.ability()
            && (WAVE.equals(c.key()) || ADAPTIVE.equals(c.key())))) return false;
    // The engine stores Morphling as the parent, and the copied hero
    // as the caster. The manager stays up across many shorter forms.
    boolean manager = m.name().equals("modifier_" + MORPH + "_manager");
    if ((manager || m.name().equals("modifier_" + MORPH))
        && MORPH.equals(c.key())
        && c.source() == m.parent()
        && good(c.target())
        && c.target() == m.caster()
        && (input.slot(m.caster()) >= 0 || (c.flags() & 128) != 0)
        && rules.enabled(MORPH)) {
      // An illusion has its own handle and no roster slot. The
      // manager's log still identifies the copied hero type.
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
              journal.key(c.key()),
              -1,
              m.duration(),
              m.ability(),
              input.mask(input.entity(m.parent())),
              c.id());
      journal.add(journal.links, row);
      intervals.heroEffects.put(m.serial(), row);
      return true;
    }
    boolean wave =
        WAVE.equals(c.key())
            && m.parent() == c.source()
            && m.name().equals("modifier_" + WAVE)
            && Math.abs(input.now - c.time()) <= 70;
    boolean strike =
        ADAPTIVE.equals(c.key())
            && c.target() == m.parent()
            && m.name().equals("modifier_morphling_adaptive_strike")
            && input.now >= c.time()
            && input.now - c.time() <= 4000;
    if (!(wave || strike) || m.caster() != c.source() || !rules.enabled(c.key())) return false;
    // Waveform already advances in the launch packet. Adaptive Strike
    // acquires a moving target at the impact position before pushing it.
    Point origin = wave ? actors.previous[j] : position(game.hero(j));
    if (origin != null && actors.previousHeroHandle[j] == m.parent() && actors.previousHeroAlive[j])
      forceIndex.forced.put(
          m.serial(),
          new Motion(c, j, Math.max(input.now, c.time()), origin, input.mask(game.hero(j)), null));
    return true;
  }

  private boolean consume(Modifier m, int tick, int j) throws IOException {
    return j >= 0 && morphlingState(m, j, castIndex.byAbility.get(m.ability()));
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
      if (m.name().equals("modifier_stunned")
          && ADAPTIVE.equals(ability)
          && rules.enabled(ADAPTIVE)) {
        row = Arrays.copyOf(row, 13);
        row[12] = input.mask(input.entity(m.parent())) & input.mask(input.entity(m.caster()));
      }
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

  private boolean ended(int serial, Motion m, int tick) throws IOException {
    boolean ended = tablesIn.endedMods.contains(serial);
    int end = input.now;
    if (!ended && input.now - m.start() < 6000) return false;
    Entity hero = game.hero(m.target());
    Point p = position(hero);
    if (ADAPTIVE.equals(m.cast().key())) {
      // The first unstunned packet can include a walking step.
      // Use the last position still under the motion controller.
      if (handle(hero) != m.cast().target() || input.now <= m.start()) return true;
      p = actors.previous[m.target()];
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
