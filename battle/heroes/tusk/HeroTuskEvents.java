package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.wire.shared.demo.proto.DemoUserMessages.CUserMsg_ParticleManager;

/** Match-local evidence and event handlers for tusk. */
final class HeroTuskEvents {
  private static final class Data {
    Point[] shards;
  }

  private static Data data(Particle p) {
    return p.local(Data.class, Data::new);
  }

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
  private final BattleFlightIndex travel;
  private final BattleAttributes traits;

  static void install(BattleRegistry registry) {
    new HeroTuskEvents(registry);
  }

  private HeroTuskEvents(BattleRegistry registry) {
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
    travel = registry.require(BattleFlightIndex.class);
    traits = registry.require(BattleAttributes.class);
    registry.require(BattleCycle.class).reset.on("tusk", 0, this::reset);
    registry.require(BattleObjectEvents.class).beforeStates.on("tusk", 130, this::beforeStates);
    registry.require(BattleModifierEvents.class).consume.on("tusk", 300, this::consume);
    registry.require(BattleLinearEvents.class).open.on("tusk", this::open);
    registry.require(BattleLinearEvents.class).stop.on("tusk", this::stop);
    registry.require(BattleLinearEvents.class).clip.on("tusk", this::clip);
    registry.require(BattleParticleEvents.class).control.on("tusk", this::control);
    registry.require(BattleParticleEvents.class).advance.on("tusk", this::advanceParticle);
  }

  private static final String SHARDS = "tusk_ice_shards",
      SNOW = "tusk_snowball",
      ROLL = "modifier_tusk_snowball_movement",
      RIDER = ROLL + "_friendly",
      WALRUS_PUNCH = "tusk_walrus_punch",
      KICK = "tusk_walrus_kick",
      BUDDIES = "tusk_drinking_buddies";

  private record TuskMotion(
      Cast cast, Modifier mod, int target, int start, Point from, int radius, Area track) {}

  private final Map<Integer, TuskMotion> tuskMotions = new LinkedHashMap<>();
  private final Map<Integer, Object[]> snowballs = new HashMap<>();

  private boolean tuskModifier(Modifier m, int j) throws IOException {
    if (m.isAura() || m.duration() <= 0 || input.slot(m.caster()) < 0) return false;
    boolean carrier = ROLL.equals(m.name()),
        guest = RIDER.equals(m.name()),
        air = m.name().equals("modifier_" + WALRUS_PUNCH + "_air_time"),
        kick = m.name().equals("modifier_" + KICK + "_air_time"),
        pull = m.name().equals("modifier_" + BUDDIES + "_pull");
    String k = air ? WALRUS_PUNCH : kick ? KICK : pull ? BUDDIES : SNOW;
    if (!(carrier
            || guest
            || air
            || kick
            || pull
            || m.name().equals("modifier_tusk_snowball_target")
            || m.name().equals("modifier_stunned"))
        || !k.equals(input.spell(input.entity(m.ability())))
        || !rules.enabled(k)) return false;
    Cast c = castIndex.byAbility.get(m.ability());
    if (c != null
        && (c.source() != m.caster()
            || !k.equals(c.key())
            || Math.abs(input.now - c.time()) > (k.equals(SNOW) ? 6200 : 150))) c = null;
    if (!air && c == null) return false;
    Entity unit = input.entity(m.parent());
    if (carrier && (m.parent() != c.source() || Math.abs(input.now - c.time()) > 150)) return false;
    if (guest) {
      int owner = j >= 0 ? j : input.ownerSlot(unit);
      if (m.parent() == c.source()
          || owner < 0
          || !Objects.equals(game.team(c.slot()), game.team(owner))) return false;
      if (j < 0
          && (!"meepo".equals(game.unitName(unit))
              || !"meepo".equals(game.heroName(owner))
              || !Boolean.TRUE.equals(p(unit, "m_bIsClone"))
              || !Boolean.FALSE.equals(p(unit, "m_bIsIllusion")))) return false;
    }
    // A punch may be a passive proc. Only an air-time modifier proves
    // who was lifted. A Snowball launch can also happen automatically.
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
            journal.key(k),
            -1,
            m.duration(),
            m.ability(),
            input.mask(unit) & input.mask(input.entity(m.caster())),
            carrier || c == null ? -1 : c.id());
    journal.add(journal.links, row);
    intervals.heroEffects.put(m.serial(), row);
    if (carrier) snowballs.put(m.serial(), row);
    if ((kick && m.parent() != m.caster() || pull && j >= 0) && position(unit) != null) {
      int radius = kick ? 250 + traits.areaBonus(c) : 0;
      // A lethal kick closes the public creep's health track at once.
      // The same entity can keep flying until air time actually ends.
      int start = Math.max(input.now, c.time());
      Area track =
          kick
                  && j < 0
                  && BattleCreeps.kind(
                          name(unit),
                          input.definition(unit),
                          integer(n(unit, "m_iTeamNum"), -1),
                          false)
                      >= 0
              ? areaRows.begin(
                  c,
                  m.parent(),
                  m.serial(),
                  start,
                  m.duration(),
                  position(unit),
                  BattleRules.ENTITY | BattleRules.SPECIAL)
              : null;
      tuskMotions.put(m.serial(), new TuskMotion(c, m, j, start, position(unit), radius, track));
    }
    return true;
  }

  private void updateTusk() throws IOException {
    if (!snowballs.isEmpty()) {
      // Read the native moving particle even when it starts and
      // breaks in one packet. CP0 binds the carrier, CP1 the target.
      for (Particle p : effects.particles.values())
        if (p.age == 0 && SNOW.equals(p.name) && p.caster == p.binding && good(p.victim))
          for (Object[] r : snowballs.values())
            if ((int) r[7] == p.caster && (int) r[13] < 0) r[13] = input.now;
      snowballs
          .entrySet()
          .removeIf(
              e ->
                  tablesIn.endedMods.contains(e.getKey())
                      || tablesIn.deleted.contains((int) e.getValue()[6]));
    }
    for (var it = tuskMotions.values().iterator(); it.hasNext(); ) {
      TuskMotion motion = it.next();
      Modifier m = motion.mod;
      Area track = motion.track;
      if (track != null && input.now >= motion.start) track.sample();
      if (!tablesIn.endedMods.contains(m.serial())
          && !tablesIn.deleted.contains(m.parent())
          && input.now - motion.start < 3000) continue;
      it.remove();
      Entity unit = input.entity(m.parent());
      Point dest = position(unit);
      if (!tablesIn.endedMods.contains(m.serial())
          || dest == null
          || input.now <= motion.start
          || motion.from.distance(dest) < 1) continue;
      if (track != null && !track.changes.isEmpty())
        journal.add(
            journal.regions,
            motion.start,
            input.now,
            motion.cast.id(),
            m.parent(),
            x(motion.from),
            y(motion.from),
            0,
            m.duration(),
            track.firstMask,
            track.evidence,
            motion.start,
            track.changes,
            List.of(),
            BattleRules.BAND,
            motion.start,
            m.serial());
      journal.add(
          journal.moves,
          motion.start,
          input.now,
          motion.cast.id(),
          motion.target,
          x(motion.from),
          y(motion.from),
          x(dest),
          y(dest),
          input.mask(unit) & input.mask(input.entity(m.caster())),
          m.parent(),
          motion.radius,
          m.serial());
    }
  }

  private void tuskWall(Object[] flight) throws IOException {
    int cast = (int) flight[6];
    if (cast < 0 || !Objects.equals(journal.names.get(SHARDS), flight[2]) || !rules.enabled(SHARDS))
      return;
    Object[] c = journal.casts.get(cast);
    if (!flight[2].equals(c[1]) || !flight[7].equals(c[5]) || (int) c[2] < 0) return;
    // CP20 is the leading stone, not the centre of the circle. CP1–7
    // alternate left and right. Keep the open ends disconnected.
    for (var entry : effects.particles.entrySet()) {
      Particle p = entry.getValue();
      if (p.age != 1
          || p.used
          || data(p).shards == null
          || p.caster != (int) c[5]
          || p.origin == null
          || !p.origin.near(data(p).shards[1])
          || p.waveDuration <= 0
          || p.waveDuration > 15) continue;
      double vx = (float) flight[12],
          vy = (float) flight[13],
          distance = (float) flight[16],
          speed = Math.hypot(vx, vy);
      if (Math.hypot(
              p.origin.x() - (float) flight[10] - distance * vx / speed,
              p.origin.y() - (float) flight[11] - distance * vy / speed)
          > 2) continue;
      List<Integer> stones = new ArrayList<>();
      for (int i : new int[] {6, 4, 2, 1, 3, 5, 7}) {
        Point pt = data(p).shards[i];
        if (pt == null) return;
        stones.add(input.now);
        stones.add(x(pt));
        stones.add(y(pt));
        stones.add(0);
      }
      int duration = millis(p.waveDuration);
      journal.add(
          journal.regions,
          input.now,
          input.now + duration,
          cast,
          0,
          p.origin.x(),
          p.origin.y(),
          0,
          duration,
          0,
          BattleRules.PARTICLE | BattleRules.SPECIAL,
          input.now,
          List.of(),
          stones,
          BattleRules.BARRIER,
          input.now,
          entry.getKey());
      p.used = true;
      return;
    }
  }

  private void reset() {
    tuskMotions.clear();
    snowballs.clear();
  }

  private void beforeStates(int tick) throws IOException {
    if (!snowballs.isEmpty() || !tuskMotions.isEmpty()) updateTusk();
  }

  private boolean consume(Modifier m, int tick, int j) throws IOException {
    if ((m.name().startsWith("modifier_tusk_") || m.name().equals("modifier_stunned"))
        && tuskModifier(m, j)) return true;
    return false;
  }

  private void open(Linear l) throws IOException {
    Cast cast = lineCast(l);
    String k = cast == null ? rules.linear(l.resource()) : cast.key();
    if (k == null) {
      journal.unknown("linearNoSpell", l.resource(), game.unitName(input.entity(l.source())));
      return;
    }
    int actor = input.slot(l.source());
    if (travel.linear.size() > 4096) {
      journal.note("linearOverflow");
      return;
    }
    BattleRules.Width width = cast == null ? null : rules.width(k, l.distance());
    int bonus = width == null ? 0 : traits.areaBonus(cast);
    Object[] line =
        a(
            input.now,
            0,
            journal.key(k),
            actor,
            -1,
            2,
            cast == null ? -1 : cast.id(),
            l.source(),
            0,
            l.id(),
            l.origin().x(),
            l.origin().y(),
            l.vx(),
            l.vy(),
            l.ax(),
            l.ay(),
            l.distance(),
            l.maxSpeed(),
            width == null ? 0 : width.near() + bonus,
            width == null ? 0 : width.far() + bonus);
    travel.linearSources.put(l.id(), "tusk");
    if (travel.linear.put(l.id(), line) != null) journal.note("linearReuse");
  }

  private void stop(int h, Object[] row) throws IOException {
    if (row != null && (int) row[0] <= input.now) {
      // A same-tick destroy still proves a launch. A zero length
      // interval must not invent visible travel or a hit.
      row[1] = input.now;
      journal.add(journal.flights, row);
      tuskWall(row);
    }
  }

  private void clip(Object[] f) throws IOException {
    Object[] row = Arrays.copyOf(f, 21);
    row[1] = input.now + 1;
    row[20] = BattleRules.CLIPPED;
    journal.add(journal.flights, row);
  }

  private Cast lineCast(Linear l) {
    return matchResource(l.resource(), l.source(), 3500);
  }

  private Cast matchResource(String res, int source, int window) {
    String known = rules.linear(res);
    Cast result = null;
    for (Iterator<Cast> it = castIndex.recent.descendingIterator(); it.hasNext(); ) {
      Cast c = it.next();
      if (input.now - c.time() > window || (good(source) && source != c.source())) continue;
      if (!c.key().equals(known) && !BattleRules.matches(res, c.key())) continue;
      if (result != null && (result.source() != c.source() || result.time() == c.time()))
        return null;
      if (result == null) result = c;
    }
    return result;
  }

  private void control(Particle p, CUserMsg_ParticleManager m) {
    if (m.hasUpdateParticleTransform()) {
      var cp = m.getUpdateParticleTransform();
      int i = cp.getControlPoint();
      if (!cp.hasPosition()) return;
      var v = cp.getPosition();
      if (SHARDS.equals(p.name)) {
        if (data(p).shards == null) data(p).shards = new Point[8];
        if (i >= 1 && i <= 7) data(p).shards[i] = world(v.getX(), v.getY());
        if (i == 20) p.origin = world(v.getX(), v.getY());
        if (i == 21 && v.getX() == v.getY() && v.getX() == v.getZ()) p.waveDuration = v.getX();
        return;
      }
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

  private void particleStart(int id, Particle p) throws IOException {
    if (data(p).shards != null) return;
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
