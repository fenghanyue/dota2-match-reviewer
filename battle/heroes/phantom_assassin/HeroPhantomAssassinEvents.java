package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleFlightIndex.Tracking;
import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.wire.shared.demo.proto.DemoUserMessages.CUserMsg_ParticleManager;

/** Match-local evidence and event handlers for phantom_assassin. */
final class HeroPhantomAssassinEvents {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattlePositions actors;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleParticles effects;
  private final BattleIntervals intervals;
  private final BattleFlightIndex travel;
  private final BattleAttributes traits;
  private final BattleHitEvents damageIn;

  static void install(BattleRegistry registry) {
    new HeroPhantomAssassinEvents(registry);
  }

  private HeroPhantomAssassinEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    actors = registry.require(BattlePositions.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    effects = registry.require(BattleParticles.class);
    intervals = registry.require(BattleIntervals.class);
    travel = registry.require(BattleFlightIndex.class);
    traits = registry.require(BattleAttributes.class);
    damageIn = registry.require(BattleHitEvents.class);
    registry.require(BattleReleases.class).observe.on("phantom_assassin", this::observe);
    registry.require(BattleModifierEvents.class).consume.on("phantom_assassin", 150, this::consume);
    registry.require(BattleHitEvents.class).observed.on("phantom_assassin", this::observed);
    registry.require(BattleParticleEvents.class).control.on("phantom_assassin", this::control);
    registry.require(BattleTableEvents.class).endAt.on("phantom_assassin", this::endAt);
  }

  private static final String DAGGER = "phantom_assassin_stifling_dagger",
      STRIKE = "phantom_assassin_phantom_strike",
      BLUR = "phantom_assassin_blur",
      FAN = "phantom_assassin_fan_of_knives";

  private void assassinCast(Cast c, Entity unit) throws IOException {
    int j = c.slot();
    if (j < 0 || c.origin() == null || (c.flags() & (32 | 256)) != 0 || !rules.enabled(c.key()))
      return;
    if (FAN.equals(c.key())) {
      int radius = 550 + traits.areaBonus(c), flags = BattleRules.ENTITY | BattleRules.SPECIAL;
      for (Particle p : effects.particles.values())
        if (p.age == 0
            && p.caster == c.source()
            && p.name.equals("phantom_assassin_shard_fan_of_knives")
            && Math.round(p.fowRadius) == radius) {
          flags |= BattleRules.PARTICLE;
          break;
        }
      journal.add(
          journal.regions,
          c.time(),
          c.time(),
          c.id(),
          c.source(),
          c.origin().x(),
          c.origin().y(),
          radius,
          0,
          input.mask(unit),
          flags | BattleRules.INSTANT,
          c.time(),
          List.of(),
          List.of(),
          BattleRules.RING,
          c.time(),
          0);
      return;
    }
    // Use CP0 from the start particle. An order alone also occurs on
    // blocked attempts. The destination is the caster, never the target.
    Point before = null;
    boolean landed = false;
    for (Particle p : effects.particles.values())
      if (p.age == 0 && p.caster == c.source()) {
        if (p.name.equals(STRIKE + "_start")) before = p.origin;
        if (p.name.equals(STRIKE + "_end")) landed = true;
      }
    if (before == null && landed && actors.previousHeroHandle[j] == c.source())
      before = actors.previous[j];
    if (before == null || before.distance(c.origin()) <= 1) return;
    int team = integer(n(input.entity(c.target()), "m_iTeamNum"), 0);
    actors.instantCuts.add(j);
    actors.paths[j].at(c.time(), c.origin(), input.mask(unit), true);
    journal.add(
        journal.moves,
        c.time(),
        c.time(),
        c.id(),
        j,
        x(before),
        y(before),
        x(c.origin()),
        y(c.origin()),
        actors.previousHeroMask[j] & input.mask(unit),
        team,
        c.target());
  }

  private Point observe(Cast c, Log l, Entity unit, Point start) throws IOException {
    if (STRIKE.equals(c.key()) || FAN.equals(c.key())) assassinCast(c, unit);
    return start;
  }

  private boolean consume(Modifier m, int tick, int j) throws IOException {
    if (!m.isAura()
        && (m.name().equals("modifier_" + FAN)
            || m.name().equals("modifier_phantom_assassin_blurred"))) {
      int actor = input.slot(m.caster()), victim = input.slot(m.parent());
      String skill = m.name().endsWith("blurred") ? BLUR : FAN;
      if (actor >= 0
          && victim >= 0
          && (skill.equals(FAN) ? m.duration() > 0 : actor == victim)
          && skill.equals(input.spell(input.entity(m.ability())))
          && rules.enabled(skill)) {
        timedLink(m, victim, actor, skill, tick);
        return true;
      }
    }
    return false;
  }

  private void observed(Log l) throws IOException {
    int target = l.realTarget() ? input.slot(l.target()) : -1;
    int actor = l.realActor() ? input.slot(l.actor()) : -1;
    if (actor < 0 && target < 0) return;
    // Never attach a damage tick to the most recent cast by
    // proximity alone. Keep the hit at the observed target.
    int victim = target >= 0 ? handle(game.hero(target)) : damageIn.additionalTarget(l, actor);
    Point p = position(input.entity(victim));
    if (p != null) {
      int id = journal.key(l.name());
      journal.add(
          journal.hits,
          l.time(),
          id,
          actor,
          target,
          l.mask(),
          p.ix(),
          p.iy(),
          l.tick(),
          victim,
          l.amount(),
          l.category(),
          input.slot(l.owner()),
          l.flags(),
          -1);
      // A direct hit may precede the geometric arrival by
      // a hull radius. Do not extend a dart past its victim.
      if (DAGGER.equals(l.name()) && actor >= 0 && l.amount() > 0 && rules.enabled(DAGGER)) {
        // Duplicated casts can launch separate handles on
        // the same tick. Only cut co-arriving projectiles.
        Tracking first = null;
        for (Tracking tr : travel.tracking.values())
          if (tr.name == id
              && tr.actor == actor
              && tr.launch.target() == victim
              && tr.pos.distance(p) <= tr.launch.speed() * .18) {
            if (first != null
                && (first.from != tr.from
                    || first.launch.source() != tr.launch.source()
                    || !first.origin.near(tr.origin))) {
              first = null;
              break;
            }
            first = tr;
          }
        if (first != null)
          for (Tracking tr : travel.tracking.values())
            if (tr.name == id
                && tr.launch.target() == victim
                && tr.from == first.from
                && tr.launch.source() == first.launch.source()
                && tr.pos.distance(p) <= tr.launch.speed() * .18
                && l.time() > tr.from) {
              tr.impact = l.time();
              tr.path.at(l.time(), p, input.mask(input.entity(victim)), false);
              if (tr.castId >= 0) journal.hits.get(journal.hits.size() - 1)[13] = tr.castId;
            }
      }
    }
  }

  private void control(Particle p, CUserMsg_ParticleManager m) {
    if (m.hasSetParticleFowProperties() && "phantom_assassin_shard_fan_of_knives".equals(p.name)) {
      var f = m.getSetParticleFowProperties();
      int end = -1;
      if (f.hasFowControlPoint()
          && f.getFowControlPoint() == 0
          && f.getFowControlPoint2() == end
          && f.getFowRadius() > 0
          && f.getFowRadius() < 4000) p.fowRadius = f.getFowRadius();
    } else if (m.hasUpdateParticleTransform()) {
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
    intervals.register("phantom_assassin", m);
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
