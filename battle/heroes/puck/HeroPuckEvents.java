package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.BattlePositions.Path;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;

/** Match-local evidence and event handlers for puck. */
final class HeroPuckEvents {
  private static final int ORDER_TICKS = 90;
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattleCommands commands;
  private final BattleCastIndex castIndex;
  private final BattleRules rules;
  private final BattleParticles effects;
  private final BattleRegions areaRows;
  private final BattleMarkers markers;
  private final BattleAttributes traits;
  private final BattleParticleEvents particlesIn;

  static void install(BattleRegistry registry) {
    new HeroPuckEvents(registry);
  }

  private HeroPuckEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    commands = registry.require(BattleCommands.class);
    castIndex = registry.require(BattleCastIndex.class);
    rules = registry.require(BattleRules.class);
    effects = registry.require(BattleParticles.class);
    areaRows = registry.require(BattleRegions.class);
    markers = registry.require(BattleMarkers.class);
    traits = registry.require(BattleAttributes.class);
    particlesIn = registry.require(BattleParticleEvents.class);
    registry.require(BattleChannelEvents.class).candidate.on("puck", this::candidate);
    registry.require(BattleChannelEvents.class).interval.on("puck", this::interval);
    registry.require(BattleCycle.class).reset.on("puck", 0, this::reset);
    registry.require(BattleParticleEvents.class).clipped.on("puck", this::clipped);
    registry.require(BattleParticleEvents.class).pulse.on("puck", this::pulse);
    registry.require(BattleParticleEvents.class).advance.on("puck", this::advanceParticle);
  }

  // The vector form of Illusory Orb has no linear projectile message.
  // CP1 gives its origin, CP0 is repeatedly updated until destruction.
  private final class Curve {
    final Cast cast;
    final Point origin;
    final int from;
    final Path trail = new Path(journal);

    Curve(Cast c, Point origin) {
      this.cast = c;
      this.origin = origin;
      from = Math.max(c.time(), input.now);
    }

    void finish(int id, int end, boolean clipped) throws IOException {
      if (end <= from || trail.data.size() < 6) {
        journal.note("shortTrail");
        return;
      }
      journal.add(
          journal.flights,
          from,
          end,
          journal.key(cast.key()),
          cast.slot(),
          -1,
          1,
          cast.id(),
          cast.source(),
          0,
          id,
          origin.ix(),
          origin.iy(),
          0,
          trail.data,
          0,
          clipped ? 5 : 6,
          cast.ability(),
          BattleRules.PARTICLE);
    }
  }

  private record SelfCast(int slot, String skill, int tick) {}

  private record SelfStart(int cast, int from, int normal) {}

  private final Map<SelfCast, Integer> candidates = new HashMap<>();
  private final Map<String, SelfStart> live = new HashMap<>();

  private void candidate(int i, Object[] c, String skill) {
    if (skill == null || (int) c[2] < 0 || !good((int) c[6])) return;
    SelfCast ref = new SelfCast((int) c[2], skill, (int) c[8]);
    candidates.merge(ref, i, (a, b) -> -1);
  }

  private void interval(Object[] e, String k, Set<Integer> measured) throws IOException {
    if (!rules.statusChannel(k)
        || !("modifier_" + k).equals(e[5])
        || e[3] == null
        || !e[3].equals(e[4])) return;
    int slot = input.slot((String) e[4]);
    if (slot < 0) return;
    int time = millis(((Number) e[1]).doubleValue());
    String id = k + "/" + slot;
    if ("modifier_add".equals(e[2])) {
      live.remove(id);
      int i = candidates.getOrDefault(new SelfCast(slot, k, (int) e[0]), -1);
      if (i < 0 || measured.contains(i)) return;
      Object[] c = journal.casts.get(i);
      if (Math.abs(time - (int) c[0]) > 70) return;
      int normal =
          e[7] instanceof Number n && n.doubleValue() > 0
              ? millis(n.doubleValue())
              : BattleCatalog.channel(k, (int) c[9]);
      live.put(id, new SelfStart(i, time, normal));
    } else if ("modifier_remove".equals(e[2])) {
      SelfStart start = live.remove(id);
      if (start == null || time < start.from || !measured.add(start.cast)) return;
      Object[] c = journal.casts.get(start.cast);
      journal.add(journal.channels, start.from, time, start.cast, start.normal, c[6], 0, 0, -1);
    }
  }

  private final Map<Particle, Curve> orbs = new IdentityHashMap<>();

  private void reset() {
    orbs.clear();
  }

  private void clipped(int id, Particle p) throws IOException {
    Curve curve = orbs.get(p);
    if (curve != null) curve.finish(id, input.now + 1, true);
  }

  private void pulse(Particle p, String skill) throws IOException {
    boolean self = "puck_waning_rift".equals(skill);
    if (self && good(p.owner)) p.origin = position(input.entity(p.owner));
    if (p.origin == null || good(p.binding)) return;
    if (p.rx <= 0) return;
    Cast cast = null;
    for (Iterator<Cast> it = castIndex.recent.descendingIterator(); it.hasNext(); ) {
      Cast c = it.next();
      if (input.now - c.time() > 100
          || !c.key().equals(skill)
          || good(p.caster) && p.caster != c.source()
          || good(p.owner) && p.owner != c.source()) continue;
      if (p.owner != c.source()) continue;
      if (cast != null) {
        journal.note("ambiguousFlash");
        return;
      }
      cast = c;
    }
    if (cast == null || !markers.flashes.add(cast.id())) return;
    p.used = true;
    // Rubick's temporary stacks can expire between launch and impact.
    int at = Math.max(cast.time(), input.now), base = traits.radius(cast);
    float measured = rules.candidate(skill, p.name, p.rx, p.ry, p.rz), expected = base;
    float size = rules.size(skill, p.name, base, p.rx, p.ry, p.rz);
    int proof = BattleRules.INSTANT | BattleRules.PARTICLE | BattleRules.SPECIAL;
    if (size > 0) proof |= BattleRules.SIZE;
    journal.add(
        journal.regions,
        at,
        at,
        cast.id(),
        0,
        p.origin.x(),
        p.origin.y(),
        size,
        0,
        0,
        proof,
        at,
        List.of(),
        List.of(),
        0,
        at,
        0,
        0,
        0,
        at,
        -1,
        measured,
        expected,
        input.now,
        input.now,
        cast.clickError(p.origin));
  }

  private void particleStart(int id, Particle p) throws IOException {
    Curve curve = orbs.get(p);
    if (p.name.equals("puck_illusory_orb_tracking_projectile")
        && rules.enabled("puck_illusory_orb")) {
      if (curve == null && p.origin != null && p.end != null && good(p.caster)) {
        Cast c = castIndex.closest("puck_illusory_orb", p.caster, 0, 100);
        if (c != null && c.origin() != null && p.end.distance(c.origin()) < 128)
          orbs.put(p, curve = new Curve(c, p.end));
      }
      if (curve != null) curve.trail.at(Math.max(input.now, curve.from), p.origin, 0, false);
      return;
    }
    String instant = rules.flash(p.name);
    if (instant != null) {
      particlesIn.pulse(instant, p, instant);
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
      Curve curve = orbs.remove(p);
      if (curve != null) {
        if (p.dirty) curve.trail.at(input.now, p.origin, 0, false);
        curve.finish(id, input.now, false);
      }
      return true;
    }
    if (p.dirty) particleStart(id, p);
    p.dirty = false;
    Curve curve = orbs.get(p);
    if (curve != null) {
      if (input.now - curve.from > 15000) {
        journal.note("trailNoEnd");
        orbs.remove(p);
        return true;
      }
      return false;
    }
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
