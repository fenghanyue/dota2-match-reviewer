package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.wire.dota.common.proto.DOTAModifiers.CDOTAModifierBuffTableEntry;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;

/** Match-local evidence and event handlers for broodmother. */
final class HeroBroodmotherEvents {
  private static final int ORDER_TICKS = 90;
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattleCommands commands;
  private final BattleCastIndex castIndex;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleParticles effects;
  private final BattleRegions areaRows;
  private final BattleAttributes traits;

  static void install(BattleRegistry registry) {
    new HeroBroodmotherEvents(registry);
  }

  private HeroBroodmotherEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    commands = registry.require(BattleCommands.class);
    castIndex = registry.require(BattleCastIndex.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    effects = registry.require(BattleParticles.class);
    areaRows = registry.require(BattleRegions.class);
    traits = registry.require(BattleAttributes.class);
    registry.require(BattleCycle.class).reset.on("broodmother", 0, this::reset);
    registry
        .require(BattleObjectEvents.class)
        .afterMotions
        .on("broodmother", 30, this::afterMotions);
    registry.require(BattleTableEvents.class).birth.on("broodmother", this::birth);
    registry.require(BattleUnitEvents.class).spawn.on("broodmother", this::spawn);
    registry.require(BattleParticleEvents.class).advance.on("broodmother", this::advanceParticle);
  }

  private final Map<Integer, Point[]> snareVectors = new HashMap<>();

  // Both particle fallback positions can point at the same anchor.
  // Validate the independent modifier vector against both handles. The
  // far anchor may retire before the primary thinker and active trap.
  private void snare(int id, Particle p, boolean warning) {
    if (!rules.enabled("broodmother_sticky_snare")
        || !good(p.caster)
        || p.caster != p.binding
        || !good(p.victim)
        || p.binding == p.victim) return;
    Area a = areaRows.active.get(p.binding), b = areaRows.active.get(p.victim);
    if (a == null || !a.cast.key().equals("broodmother_sticky_snare") || (a.cast.flags() & 2) == 0)
      return;
    if (warning) {
      Point[] v = snareVectors.get(a.serial);
      if (v == null
          || b == null
          || b.cast != a.cast
          || b.packetStart != a.packetStart
          || a.packetStart != input.now
          || !v[0].near(a.center)
          || !v[1].near(b.center)
          || v[0].distance(v[1]) < 1
          || v[0].distance(v[1]) > 901) return;
      a.axisEnd = b.center;
      a.peer = b.parent;
      a.residual = Math.round(v[0].distance(a.center) * 1000);
      b.residual = Math.round(v[1].distance(b.center) * 1000);
      a.observed = b.observed = Math.max(a.from, input.now);
      a.activated = Integer.MAX_VALUE;
      int flags = BattleRules.PARTICLE | BattleRules.THREAD | BattleRules.SPECIAL;
      a.evidence |= flags | BattleRules.VECTOR | BattleRules.WARNING;
      b.evidence |= flags | BattleRules.SECONDARY;
    } else {
      // CP2 gives the thread length, never a radius. Wait for the
      // actual activation packet, even after the nominal two seconds.
      if (a.peer != p.victim || p.width != 900 || a.activated != Integer.MAX_VALUE) return;
      a.activated = input.now;
      HeroBroodmotherRegion.bind(a, id);
    }
    p.used = true;
  }

  private void reset() {
    snareVectors.clear();
  }

  private void afterMotions(int tick) throws IOException {
    snareVectors.clear();
  }

  private void birth(String k, CDOTAModifierBuffTableEntry entry) {
    if (entry != null
        && "modifier_broodmother_sticky_snare".equals(k)
        && rules.enabled("broodmother_sticky_snare")
        && entry.hasVStart()
        && entry.hasVEnd()) {
      var a = entry.getVStart();
      var b = entry.getVEnd();
      Point start = world(a.getX(), a.getY()), end = world(b.getX(), b.getY());
      if (start != null && end != null)
        snareVectors.put(entry.getSerialNum(), new Point[] {start, end});
    }
  }

  private void spawn(String ability, int handle, Entity e, int tick, String specific, String unit)
      throws IOException {
    Entity owner = game.reference(e, "m_hOwnerEntity");
    if (owner == null) return;
    Cast c = castIndex.closest(ability, owner.getHandle(), 0, 2000);
    if (c == null || BattleRules.samePacketSpawn(ability) && c.tick() != tick) return;
    int life = 0;
    Area z =
        areaRows.begin(
            c,
            handle,
            0,
            Math.max(c.time(), input.now),
            life,
            position(e),
            BattleRules.ENTITY | BattleRules.SUMMON);
    if (specific != null) z.bindingName = journal.key(specific);
    areaRows.active.put(handle, z);
  }

  private void particleStart(int id, Particle p) throws IOException {
    if (p.name.equals("broodmother_scepter_sticky_snare_telegraph")
        || p.name.equals("broodmother_scepter_sticky_snare")) {
      snare(id, p, p.name.endsWith("_telegraph"));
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
