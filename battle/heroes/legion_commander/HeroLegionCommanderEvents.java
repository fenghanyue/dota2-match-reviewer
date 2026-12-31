package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.wire.dota.common.proto.DOTAModifiers.CDOTAModifierBuffTableEntry;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;
import skadistats.clarity.wire.shared.demo.proto.DemoUserMessages.CUserMsg_ParticleManager;

/** Match-local evidence and event handlers for legion_commander. */
final class HeroLegionCommanderEvents {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattleCastIndex castIndex;
  private final BattleStatusInput tablesIn;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleParticles effects;
  private final BattleIntervals intervals;
  private final BattleAttributes traits;

  static void install(BattleRegistry registry) {
    new HeroLegionCommanderEvents(registry);
  }

  private HeroLegionCommanderEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    castIndex = registry.require(BattleCastIndex.class);
    tablesIn = registry.require(BattleStatusInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    effects = registry.require(BattleParticles.class);
    intervals = registry.require(BattleIntervals.class);
    traits = registry.require(BattleAttributes.class);
    registry.require(BattleReleases.class).observe.on("legion_commander", this::observe);
    registry.require(BattleCycle.class).reset.on("legion_commander", 0, this::reset);
    registry.require(BattleTableEvents.class).refresh.on("legion_commander", this::refresh);
    registry.require(BattleTableEvents.class).forget.on("legion_commander", this::forget);
    registry.require(BattleModifierEvents.class).consume.on("legion_commander", 140, this::consume);
    registry.require(BattleParticleEvents.class).control.on("legion_commander", this::control);
    registry.require(BattleTableEvents.class).endAt.on("legion_commander", this::endAt);
  }

  private static final String ODDS = "legion_commander_overwhelming_odds",
      DUEL = "legion_commander_duel",
      PRESS = "legion_commander_press_the_attack",
      PRESS_MOD = "modifier_" + PRESS;

  // The area particle has no owner. Require a matching ground order or
  // self-cast, or a victory on the same unit as the new self buff.
  private void pressArea(Modifier m, int tick) throws IOException {
    if (!game.hasUpgrade(m.caster(), true)) return;
    Cast c = castIndex.byAbility.get(m.ability());
    boolean manual =
        c != null && c.tick() == tick && c.source() == m.caster() && PRESS.equals(c.key());
    Point center = position(input.entity(m.caster()));
    if (manual) {
      if (c.click() != null) center = c.click();
      else if (c.target() != m.caster()) return;
    } else {
      c = castIndex.closest(DUEL, m.caster(), 0, 10000);
      if (c == null) return;
      boolean won = false;
      for (Particle p : effects.particles.values())
        if (p.age == 0 && p.owner == m.caster() && "legion_commander_duel_victory".equals(p.name))
          won = true;
      if (!won) return;
    }
    int radius = 500 + HeroLegionCommanderDefinition.INSTANCE.areaBonus(traits, m.caster());
    for (Particle p : effects.particles.values())
      if (p.age == 0
          && !p.used
          && (PRESS + "_aoe").equals(p.name)
          && p.origin != null
          && p.origin.near(center)
          && p.rx == radius
          && p.ry == 0
          && p.rz == 0) {
        int at = (int) intervals.heroEffects.get(m.serial())[0];
        int flags =
            BattleRules.PARTICLE | BattleRules.SPECIAL | BattleRules.SIZE | BattleRules.INSTANT;
        if (!manual) flags |= BattleRules.SECONDARY;
        journal.add(
            journal.regions,
            at,
            at,
            c.id(),
            m.caster(),
            p.origin.x(),
            p.origin.y(),
            radius,
            0,
            input.mask(input.entity(m.caster())),
            flags,
            at,
            List.of(),
            List.of(),
            0,
            at,
            m.serial(),
            0,
            0,
            at,
            -1,
            p.rx,
            radius,
            input.now,
            input.now,
            c.clickError(p.origin),
            journal.key(PRESS));
        p.used = true;
        return;
      }
  }

  private Point observe(Cast c, Log l, Entity unit, Point start) throws IOException {
    int actor = c.slot();
    int source = c.source();
    int time = c.time();
    int flags = c.flags();
    if (ODDS.equals(c.key()) && actor >= 0 && start != null && rules.enabled(ODDS)) {
      int size = traits.radius(c) + ((flags & 4) != 0 ? 100 : 0);
      int evidence = BattleRules.ENTITY | BattleRules.INSTANT | BattleRules.SPECIAL;
      for (Particle p : effects.particles.values())
        if (p.age == 0
            && p.caster == source
            && "legion_commander_odds".equals(p.name)
            && p.origin != null
            && p.width == size) {
          start = p.origin;
          evidence |= BattleRules.PARTICLE | BattleRules.SIZE;
          break;
        }
      journal.add(
          journal.regions,
          time,
          time,
          c.id(),
          source,
          start.x(),
          start.y(),
          size,
          0,
          c.mask() & input.mask(unit),
          evidence,
          time,
          List.of(),
          List.of(),
          0,
          time,
          0);
    }
    return start;
  }

  private final Map<Integer, Float> targetCreation = new HashMap<>();

  private void reset() {
    targetCreation.clear();
  }

  private boolean refresh(int id, String k, CDOTAModifierBuffTableEntry entry, Modifier old) {
    if (entry != null
        && ("modifier_legion_commander_press_the_attack".equals(k))
        && entry.hasCreationTime()) {
      Float before = targetCreation.put(entry.getSerialNum(), entry.getCreationTime());
      // Refresh of an existing entity can keep its serial. A newer
      // creation time, not a stack packet, restarts the advertised clock.
      if (old != null
          && old.serial() == entry.getSerialNum()
          && old.parent() == entry.getParent()
          && before != null
          && entry.getCreationTime() > before + .01f
          && entry.hasDuration()) {
        Modifier refreshed =
            new Modifier(
                old.serial(),
                old.parent(),
                old.caster(),
                old.ability(),
                old.aura(),
                old.name(),
                entry.getAbilityLevel(),
                millis(entry.getDuration()),
                old.isAura());
        tablesIn.modifiers.put(id, refreshed);
        tablesIn.pendingMods.add(refreshed);
        return true;
      }
    }
    return false;
  }

  private void forget(Modifier old) {
    targetCreation.remove(old.serial());
  }

  private boolean consume(Modifier m, int tick, int j) throws IOException {
    if (!m.isAura() && (PRESS_MOD.equals(m.name()) || ("modifier_" + DUEL).equals(m.name()))) {
      String skill = PRESS_MOD.equals(m.name()) ? PRESS : DUEL;
      int actor = input.slot(m.caster()), target = input.slot(m.parent());
      if (actor >= 0
          && target >= 0
          && m.duration() > 0
          && rules.enabled(skill)
          && skill.equals(input.spell(input.entity(m.ability())))) {
        timedLink(m, target, actor, skill, tick);
        if (PRESS.equals(skill) && m.parent() == m.caster()) pressArea(m, tick);
        return true;
      }
    }
    return false;
  }

  private void control(Particle p, CUserMsg_ParticleManager m) {
    if (m.hasUpdateParticleTransform()) {
      var cp = m.getUpdateParticleTransform();
      int i = cp.getControlPoint();
      if (!cp.hasPosition()) return;
      var v = cp.getPosition();
      if (i == 0) {
        p.origin = world(v.getX(), v.getY());
        p.startZ = v.getZ();
      }
      if (i == 1) {
        p.end = world(v.getX(), v.getY());
        p.endZ = v.getZ();
      }
      if (i == 3) p.axis = world(v.getX(), v.getY());
      if (i == 4
          && "legion_commander_odds".equals(p.name)
          && v.getX() == v.getY()
          && v.getX() == v.getZ()) p.width = v.getX();
      if (i == 2 && v.getX() == v.getY()) p.width = v.getX();
      if (i == BattleRules.radiusPoint(p.name)) {
        p.rx = v.getX();
        p.ry = v.getY();
        p.rz = v.getZ();
      }
    } else if (m.hasUpdateParticleEnt()) {
      var cp = m.getUpdateParticleEnt();
      if (cp.getControlPoint() == 1) {
        p.victim = cp.getEntityHandle();
      }
      if (cp.getControlPoint() == 3) p.chain = cp.getEntityHandle();
      if (cp.getControlPoint() == 0) {
        p.binding = cp.getEntityHandle();
        if (cp.hasFallbackPosition()) {
          var v = cp.getFallbackPosition();
          p.origin = world(v.getX(), v.getY());
        }
      }
    }
  }

  private void timedLink(Modifier m, int j, int actor, String skill, int tick) throws IOException {
    timedLink(m, j, actor, skill, tick, -1);
  }

  private Object[] timedLink(Modifier m, int j, int actor, String skill, int tick, int cast)
      throws IOException {
    int from = statusTime(tick, j, actor, m.name(), true, input.now);
    if (cast >= 0) from = Math.max(from, (int) journal.casts.get(cast)[0]);
    Object[] prior = intervals.heroEffects.get(m.serial());
    if (prior != null) prior[9] = from;
    Object[] row =
        a(
            from,
            j,
            journal.key(m.name()),
            actor,
            m.aura(),
            m.serial(),
            m.parent(),
            m.caster(),
            journal.key(skill),
            -1,
            m.duration(),
            m.ability(),
            input.mask(input.entity(m.parent())));
    if (cast >= 0) {
      row = Arrays.copyOf(row, 14);
      row[13] = cast;
    }
    journal.add(journal.links, row);
    intervals.heroEffects.put(m.serial(), row);
    intervals.register("legion_commander", m);
    return row;
  }

  private int endAt(Object[] link, Modifier exact, int tick) {
    return statusTime(tick, (int) link[1], (int) link[3], exact.name(), false, input.now);
  }

  private int statusTime(
      int tick, int target, int actor, String kind, boolean start, int fallback) {
    if (target < 0 || actor < 0) return fallback;
    if (!intervals.motionTimes.isEmpty()) {
      Integer t =
          intervals.motionTimes.get(
              new MotionStamp(game.heroName(actor), game.heroName(target), kind, start));
      if (t != null && t >= 0 && Math.abs(t - input.now) <= 80) return t;
    }
    for (int i = game.events().size() - 1; i >= 0; i--) {
      Object[] e = (Object[]) game.events().get(i);
      if ((int) e[0] != tick) break;
      if (kind.equals(e[5])
          && Objects.equals(game.heroName(actor), e[3])
          && Objects.equals(game.heroName(target), e[4])
          && (start ? "modifier_add" : "modifier_remove").equals(e[2])) {
        int t = millis(((Number) e[1]).doubleValue() - game.startTime());
        if (Math.abs(t - input.now) <= 80) return t;
      }
    }
    return fallback;
  }
}
