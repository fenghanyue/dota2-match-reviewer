package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.wire.shared.demo.proto.DemoUserMessages.CUserMsg_ParticleManager;

/** Match-local evidence and event handlers for earthshaker. */
final class HeroEarthshakerEvents {
  private static final int ORDER_TICKS = 90;
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattleCommands commands;
  private final BattleCastIndex castIndex;
  private final BattleStatusInput tablesIn;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleParticles effects;
  private final BattleRegions areaRows;
  private final BattleIntervals intervals;
  private final BattleAttributes traits;

  static void install(BattleRegistry registry) {
    new HeroEarthshakerEvents(registry);
  }

  private HeroEarthshakerEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    commands = registry.require(BattleCommands.class);
    castIndex = registry.require(BattleCastIndex.class);
    tablesIn = registry.require(BattleStatusInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    effects = registry.require(BattleParticles.class);
    areaRows = registry.require(BattleRegions.class);
    intervals = registry.require(BattleIntervals.class);
    traits = registry.require(BattleAttributes.class);
    registry.require(BattleReleases.class).observe.on("earthshaker", this::observe);
    registry.require(BattleCycle.class).reset.on("earthshaker", 0, this::reset);
    registry
        .require(BattleObjectEvents.class)
        .beforeStates
        .on("earthshaker", 30, this::beforeStates);
    registry
        .require(BattleCompletion.class)
        .beforeConnections
        .on("earthshaker", 60, this::beforeConnections);
    registry.require(BattleModifierEvents.class).consume.on("earthshaker", 200, this::consume);
    registry.require(BattleParticleEvents.class).control.on("earthshaker", this::control);
    registry.require(BattleParticleEvents.class).advance.on("earthshaker", this::advanceParticle);
    registry.require(BattleTableEvents.class).endAt.on("earthshaker", this::endAt);
  }

  private static final String FISSURE = "earthshaker_fissure",
      TOTEM = "earthshaker_enchant_totem",
      SHOCK = "earthshaker_aftershock",
      ECHO = "earthshaker_echo_slam";
  private final Map<Integer, Area> ridges = new LinkedHashMap<>();
  private final Map<Integer, Motion> leaps = new HashMap<>();

  private boolean shakerModifier(Modifier m, int j, int tick) throws IOException {
    String skill =
        switch (m.name()) {
          case "modifier_earthshaker_fissure_stun", "modifier_earthshaker_fissure_shard" -> FISSURE;
          case "modifier_earthshaker_enchant_totem", "modifier_earthshaker_enchant_totem_leap" ->
              TOTEM;
          case "modifier_stunned" -> SHOCK;
          default -> null;
        };
    if (skill == null
        || m.isAura()
        || !rules.enabled(skill)
        || !skill.equals(input.spell(input.entity(m.ability())))) return false;
    int actor = input.slot(m.caster());
    if (actor < 0) return false;
    if (m.name().endsWith("_shard"))
      return true; // the thinker anchors the wall, not an extra circle
    if (j < 0) return false;
    if (m.name().endsWith("_leap")) {
      Cast c = castIndex.byAbility.get(m.ability());
      if (c != null
          && c.source() == m.parent()
          && c.tick() == tick
          && c.slot() == j
          && (c.flags() & 2) != 0
          && c.target() != c.source()
          && c.origin() != null)
        leaps.put(
            m.serial(),
            new Motion(c, j, c.time(), c.origin(), input.mask(input.entity(m.parent())), null));
    } else if (m.duration() > 0) timedLink(m, j, actor, skill, tick);
    return true;
  }

  private void shakerPacket(int tick) throws IOException {
    for (var it = leaps.entrySet().iterator(); it.hasNext(); ) {
      var pair = it.next();
      Motion m = pair.getValue();
      if (!tablesIn.endedMods.contains(pair.getKey()) && input.now - m.start() < 3000) continue;
      it.remove();
      Point to = position(input.entity(m.cast().source()));
      int end = statusTime(tick, m.target(), m.target(), "modifier_" + TOTEM, true, input.now);
      if (tablesIn.endedMods.contains(pair.getKey())
          && to != null
          && end > m.start()
          && m.from().distance(to) > 1)
        journal.add(
            journal.moves,
            m.start(),
            end,
            m.cast().id(),
            m.target(),
            x(m.from()),
            y(m.from()),
            x(to),
            y(to),
            m.visibility());
    }
    for (var it = ridges.entrySet().iterator(); it.hasNext(); ) {
      var pair = it.next();
      Area z = pair.getValue();
      if (input.now >= z.from + z.normal
          || tablesIn.endedMods.contains(z.serial)
          || effects.endedParticles.contains(pair.getKey())) {
        z.finish(Math.min(input.now, z.from + z.normal));
        it.remove();
      }
    }
  }

  private void shakerParticle(int id, Particle p) throws IOException {
    if (!good(p.caster)) return;
    if (FISSURE.equals(p.name)) {
      if (p.origin == null
          || p.end == null
          || p.origin.distance(p.end) < 1
          || p.speed <= 0
          || p.speed > 15) return;
      Cast c = castIndex.closest(FISSURE, p.caster, 0, 100);
      if (c == null || c.slot() < 0) return;
      Modifier shard = null;
      for (Modifier m : tablesIn.pendingMods)
        if (m.caster() == c.source()
            && m.ability() == c.ability()
            && m.name().equals("modifier_earthshaker_fissure_shard")) shard = m;
      // CP0/1 span the rocks, CP2 is their lifetime. FOW radius is
      // not the obstruction width or a list of stunned victims.
      Area z =
          areaRows.begin(
              c,
              shard == null ? 0 : shard.parent(),
              shard == null ? 0 : shard.serial(),
              c.time(),
              millis(p.speed),
              p.origin,
              BattleRules.VECTOR | BattleRules.PARTICLE | BattleRules.SPECIAL);
      z.axisEnd = p.end;
      z.measured = p.fowRadius;
      z.firstMask = input.mask(input.entity(z.parent));
      ridges.put(id, z);
    } else {
      if (p.rx <= 0 || p.rx > 2000 || p.rx != p.ry) return;
      if (p.origin != null && p.owner != p.caster) {
        // A line of ground pulses starts at the exact CP0 of a
        // live Shard thinker. Coalesce them without refreshing it.
        for (Area z : ridges.values())
          if (z.cast.source() == p.caster && z.serial > 0 && p.origin.near(z.center))
            z.waves.addAll(
                List.of(Math.max(p.created, z.from), x(p.origin), y(p.origin), Math.round(p.rx)));
      } else if (p.owner == p.caster) {
        Cast trigger = null;
        for (Iterator<Cast> it = castIndex.recent.descendingIterator(); it.hasNext(); ) {
          Cast c = it.next();
          if (c.source() != p.caster || c.slot() < 0) continue;
          if ((FISSURE.equals(c.key()) || ECHO.equals(c.key()))
                  && Math.abs(c.time() - input.now) <= 80
              || TOTEM.equals(c.key())
                  && (Math.abs(c.time() - input.now) <= 80
                      || input.now - c.time() < 3000
                          && tablesIn.pendingMods.stream()
                              .anyMatch(
                                  m ->
                                      m.caster() == c.source()
                                          && m.ability() == c.ability()
                                          && m.name().equals("modifier_" + TOTEM)))) {
            trigger = c;
            break;
          }
        }
        Point point = position(input.entity(p.owner));
        if (trigger == null || point == null) return;
        int at =
            TOTEM.equals(trigger.key())
                ? statusTime(
                    input.packetTick,
                    trigger.slot(),
                    trigger.slot(),
                    "modifier_" + TOTEM,
                    true,
                    Math.max(input.now, trigger.time()))
                : trigger.time();
        if (!Objects.equals(lastShock.put(p.owner, at), at)) {
          journal.add(
              journal.regions,
              at,
              at,
              trigger.id(),
              p.owner,
              point.x(),
              point.y(),
              Math.round(p.rx),
              0,
              input.mask(input.entity(p.owner)),
              BattleRules.INSTANT | BattleRules.PARTICLE | BattleRules.SIZE | BattleRules.SECONDARY,
              at,
              List.of(),
              List.of(),
              BattleRules.RING,
              at,
              0,
              0,
              0,
              at,
              -1,
              p.rx,
              0,
              input.now,
              input.now,
              -1,
              journal.key(SHOCK));
        }
      }
    }
    p.used = true;
  }

  private final Map<Integer, Integer> lastShock = new HashMap<>();

  private Point observe(Cast c, Log l, Entity unit, Point start) throws IOException {
    int actor = c.slot();
    int source = c.source();
    int time = c.time();
    if (ECHO.equals(c.key()) && actor >= 0 && start != null && rules.enabled(ECHO)) {
      int radius = 700 + traits.areaBonus(c);
      journal.add(
          journal.regions,
          time,
          time,
          c.id(),
          source,
          start.x(),
          start.y(),
          radius,
          0,
          input.mask(unit),
          BattleRules.ENTITY | BattleRules.SPECIAL | BattleRules.INSTANT,
          time,
          List.of(),
          List.of(),
          BattleRules.RING,
          time,
          0);
    }
    return start;
  }

  private void reset() {
    ridges.clear();
    leaps.clear();
    lastShock.clear();
  }

  private void beforeStates(int tick) throws IOException {
    // A talent remnant can be created in the packet ending its flight.
    shakerPacket(tick);
  }

  private void beforeConnections(Map<String, Object> out) throws IOException {
    for (Area z : ridges.values()) {
      z.evidence |= BattleRules.CLIPPED;
      z.finish(input.now + 1);
    }
  }

  private boolean consume(Modifier m, int tick, int j) throws IOException {
    return shakerModifier(m, input.slot(m.parent()), tick);
  }

  private void control(Particle p, CUserMsg_ParticleManager m) {
    if (m.hasSetParticleFowProperties() && FISSURE.equals(p.name)) {
      var f = m.getSetParticleFowProperties();
      int end = 1;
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
      if (i == 2 && FISSURE.equals(p.name)) p.speed = v.getX();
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

  private void particleStart(int id, Particle p) throws IOException {
    if ((FISSURE.equals(p.name) || SHOCK.equals(p.name)) && rules.enabled(p.name)) {
      shakerParticle(id, p);
      return;
    }
    // Some auras attach to an entity without a separate CP0. Their
    // positions must not count as independent center measurements.
    boolean attached = p.origin == null && BattleRules.attached(p.name);
    if (attached) {
      Area parent = areaRows.active.get(p.owner);
      if (parent == null
          || !rules.enabled(parent.cast.key())
          || !rules.particle(p.name, parent.cast.key())) return;
      p.origin = parent.center;
    }
    if (p.origin == null) return;
    Area chosen = null;
    for (Area z : areaRows.active.values()) {
      Cast c = z.cast;
      if (attached && z.parent != p.owner) continue;
      if (!rules.particle(p.name, c.key())) continue;
      if (p.caster != c.source() && p.owner != z.parent && p.binding != z.parent) {
        // A few stationary effects carry no owner handle. Require
        // an unambiguous, co-located, newly created thinker of the
        // same ability. Never relax a conflicting explicit owner.
        if (good(p.caster)
            || good(p.binding)
            || good(p.owner)
            || Math.abs(input.now - z.from) > 100
            || (z.evidence & BattleRules.ENTITY) == 0) continue;
      }
      if (z.center != null ? !z.center.near(p.origin) : !confirmedPoint(c, p.origin)) continue;
      if (chosen != null) {
        journal.note("ambiguousParticle");
        return;
      }
      chosen = z;
    }
    if (chosen == null) {
      // No thinker. Only a CP0 matching one of the actual actor's
      // candidate points can supply a center. Never trust CP1 alone.
      if (p.rx <= 0 || !good(p.caster)) return;
      Cast candidate = null;
      for (Iterator<Cast> it = castIndex.recent.descendingIterator(); it.hasNext(); ) {
        Cast c = it.next();
        if (input.now - c.time() > 3000
            || c.source() != p.caster
            || !rules.particle(p.name, c.key())
            || !confirmedPoint(c, p.origin)) continue;
        int r = rules.size(c.key(), p.name, traits.radius(c), p.rx, p.ry, p.rz);
        if (r == 0) continue;
        if (candidate != null) {
          journal.note("ambiguousPoint");
          return;
        }
        candidate = c;
      }
      if (candidate != null) {
        // A late particle can miss the activation window while the
        // real thinker already occupies this point. Never draw both.
        for (Area z : areaRows.active.values())
          if (z.cast == candidate && z.center != null && z.center.near(p.origin)) {
            journal.note("duplicatePoint");
            return;
          }
        chosen =
            areaRows.begin(candidate, 0, 0, candidate.time(), 0, p.origin, BattleRules.PARTICLE);
        chosen.observed = Math.max(candidate.time(), input.now);
        areaRows.particleAreas.put(id, chosen);
      }
    }
    if (chosen == null) return;
    Area z = chosen;
    if (!attached
        && z.residual < 0
        && z.center != null
        && z.center.near(p.origin)
        && (z.evidence & BattleRules.ENTITY) != 0
        && ((z.evidence & BattleRules.PARTICLE) == 0 || (z.evidence & BattleRules.LAUNCH) != 0))
      z.residual = Math.round(z.center.distance(p.origin) * 1000);
    if (z.center == null) {
      z.center = p.origin;
      z.observed = Math.max(input.now, z.from);
    }
    z.evidence |= BattleRules.PARTICLE;
    int expected = traits.radius(z.cast);
    int r = rules.size(z.cast.key(), p.name, expected, p.rx, p.ry, p.rz);
    float measured = rules.candidate(z.cast.key(), p.name, p.rx, p.ry, p.rz);
    if (expected > 0 && measured > 0 && (z.measured == 0 || r > 0 && z.radius == 0)) {
      z.measured = measured;
      z.expected = expected;
    }
    if (r > 0) {
      if (r != z.cast.radius()) z.evidence |= BattleRules.SPECIAL;
      p.used = true;
      if (z.radius == 0) z.radiusAt = Math.max(z.from, input.now);
      z.radius = r;
      z.evidence |= BattleRules.SIZE;
      if (rules.enabled(z.cast.key())
          && BattleRules.impact(z.cast.key())
          && input.now - z.from > 100
          && !p.name.endsWith("_pre")) z.evidence |= BattleRules.TERMINAL;
    }
  }

  private boolean advanceParticle(int id, Particle p, int tick) throws IOException {
    if (effects.endedParticles.contains(id)) {
      return true;
    }
    if (p.dirty) particleStart(id, p);
    p.dirty = false;
    return p.used || ++p.age > 3;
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
    intervals.register("earthshaker", m);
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

  private boolean confirmedPoint(Cast c, Point p) {
    if (p == null) return false;
    for (Order o : commands.orders)
      if (o.type() == 5
          && o.source() == c.source()
          && o.key().equals(c.key())
          && o.tick() <= c.tick()
          && c.tick() - o.tick() <= ORDER_TICKS
          && p.near(o.point())) return true;
    return false;
  }
}
