package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.wire.shared.demo.proto.DemoUserMessages.CUserMsg_ParticleManager;

/** Match-local evidence and event handlers for jakiro. */
final class HeroJakiroEvents {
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
  private final BattleAttributes traits;

  static void install(BattleRegistry registry) {
    new HeroJakiroEvents(registry);
  }

  private HeroJakiroEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    commands = registry.require(BattleCommands.class);
    castIndex = registry.require(BattleCastIndex.class);
    tablesIn = registry.require(BattleStatusInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    effects = registry.require(BattleParticles.class);
    areaRows = registry.require(BattleRegions.class);
    traits = registry.require(BattleAttributes.class);
    registry.require(BattleRegions.class).register("jakiro", Region::new);
    registry.require(BattleParticleEvents.class).control.on("jakiro", this::control);
    registry.require(BattleParticleEvents.class).advance.on("jakiro", this::advanceParticle);
  }

  // Jakiro's point and unit casts emit the same *fixed* world axes.
  // CP1 is velocity for Dual Breath, a destination for the other two.
  // The click and the victim's later position never define the axis.
  private static final String FROST = "jakiro_dual_breath" + "_ice",
      HEAT = "jakiro_dual_breath" + "_fire",
      ICE_EDGE = "jakiro_macropyre" + "_ice_edge";

  private void jakiroAxis(int id, Particle p, int tick) throws IOException {
    boolean breath = FROST.equals(p.name) || HEAT.equals(p.name),
        ice = "jakiro_ice_path".equals(p.name),
        edge = ICE_EDGE.equals(p.name),
        fire = HEAT.equals(p.name);
    String skill = breath ? "jakiro_dual_breath" : ice ? "jakiro_ice_path" : "jakiro_macropyre";
    Point end = breath ? p.axis : p.end;
    if (!rules.enabled(skill) || !good(p.caster) || p.origin == null || end == null) return;
    Cast c = null;
    for (Cast candidate : castIndex.recent) {
      if (candidate.source() != p.caster || !skill.equals(candidate.key())) continue;
      int dt = tick - candidate.tick();
      if (fire ? dt < 6 || dt > 8 : dt != 0) continue;
      if (c != null) return;
      c = candidate;
    }
    if (c == null || c.slot() < 0 || c.level() < 1 || !good(c.ability())) return;
    double length = p.origin.distance(end);
    if (length < 100 || length > 4000 || !(p.speed > 0)) return;
    int start = c.time() + (fire ? 200 : 0), normal = millis(p.speed);
    int flags = BattleRules.PARTICLE | BattleRules.SPECIAL | BattleRules.VECTOR;
    if (fire || edge) flags |= BattleRules.SECONDARY;
    Area z = areaRows.begin(c, 0, 0, start, normal, p.origin, flags);
    z.axisEnd = end;
    if (breath) {
      // The particle traverses the whole distance in CP4.x - 1 s.
      // Compare CP1 to both components of CP3 - CP0, even for the
      // longer talent shot or an increased area/cast range.
      if (normal > 4000
          || Math.hypot(
                  p.rx * p.speed - (end.x() - p.origin.x()),
                  p.ry * p.speed - (end.y() - p.origin.y()))
              > 1
          || p.width < 150
          || p.width > 1000
          || p.fowRadius != p.width + 125) return;
      z.radius = Math.round(p.width);
      z.measured = p.width;
      z.expected = 150 + traits.areaBonus(c);
      z.observed = Math.max(start, input.now);
    } else if (ice) {
      // CP2 includes the telegraph in its duration and reflects
      // both skill level and the +0.4 second talent.
      if (normal < 3200 || normal > 5100 || millis(p.ux) != 200) return;
      z.activated = start + 200;
      z.evidence |= BattleRules.WARNING;
      z.expected = 150 + traits.areaBonus(c);
      if (p.fowRadius == z.expected) z.radius = z.expected;
    } else {
      // The flame particle is released immediately. Its CP2, not
      // that release, marks expiry. Each upgrade rail has its own
      // measured start and end, offset along and across the flame.
      if (normal != ((c.flags() & 2) != 0 ? 15000 : 10000)) return;
      if (edge) {
        if ((c.flags() & 2) == 0) return;
        z.radius = 50;
      } else {
        if (p.width < 250 || p.width > 1000 || p.width != p.fowRadius) return;
        z.radius = Math.round(p.width);
        z.measured = p.width;
        z.expected = 250 + traits.areaBonus(c) / 2;
      }
    }
    if (z.measured > 0 && z.measured == z.expected) z.evidence |= BattleRules.SIZE;
    if (breath || ice) areaRows.particleAreas.put(id, z);
    else z.finish(start + normal);
  }

  private final class Region extends Area {
    Region(Cast cast, int parent, int serial, int start, int duration, Point center, int flags) {
      super(
          game.profile, "jakiro", input.now, cast, parent, serial, start, duration, center, flags);
      if ((flags & BattleRules.SUMMON) != 0
          && start - cast.time() > 100
          && BattleRules.initialGroup(cast.key())) evidence |= BattleRules.SECONDARY;
      if (rules.enabled(cast.key())) {
        if (BattleRules.delay(cast.key()) > 0) {
          evidence |= BattleRules.WARNING;
          activated = start + BattleRules.delay(cast.key());
        }
      }
    }

    @Override
    void onSample() throws IOException {
      Entity parentEntity = input.entity(parent);
      if (parentEntity == null) return;
      Point p =
          (evidence & BattleRules.FOLLOW) != 0
              ? position(input.entity(cast.target()))
              : position(parentEntity);
      int vis = input.mask(parentEntity);
      if (p == null) return;
      append(journal, game, input.now, p, vis);
    }

    @Override
    void onEnd(int end, int castId) throws IOException {
      int packetEnd = end;
      if (center == null || end <= from || observed >= end) {
        journal.note("noAreaPosition");
        return;
      }
      write(journal, end, castId, rules.shape(cast.key()), packetEnd, cast.clickError(center));
    }

    @Override
    void particleEnd() throws IOException {
      int end = input.now;
      if ("jakiro_ice_path".equals(cast.key()) || "jakiro_dual_breath".equals(cast.key())) {
        // Two game ticks per particle packet. Preserve early
        // destruction, align quantised normal expiry to CP2/4.
        int elapsed = input.now - packetStart;
        end = from + (elapsed + 70 < normal ? elapsed : normal);
      }
      finish(end);
    }

    @Override
    boolean expireClone() throws IOException {
      if (tablesIn.endedMods.contains(serial)
          || tablesIn.deleted.contains(parent)
          || integer(n(input.entity(parent), "m_iHealth"), 1) == 0) {
        finish(input.now);
        return true;
      }
      sample();
      return false;
    }

    @Override
    boolean expireBeam(int tick) throws IOException {
      if (!tablesIn.endedMods.contains(serial) && !tablesIn.deleted.contains(parent)) return false;
      finish(input.now);
      return true;
    }

    @Override
    boolean expire() throws IOException {
      if ((serial != 0 && tablesIn.endedMods.contains(serial))
          || tablesIn.deleted.contains(parent)
          || serial == 0 && integer(n(input.entity(parent), "m_iHealth"), 1) == 0) {
        finish(input.now);
        return true;
      }
      return false;
    }

    @Override
    void truncateParticle() throws IOException {
      if (axisEnd != null && normal > input.now - from) {
        evidence |= BattleRules.CLIPPED;
        finish(input.now + 1);
      } else journal.note("particleNoEnd");
    }
  }

  private void control(Particle p, CUserMsg_ParticleManager m) {
    if (m.hasSetParticleFowProperties() && p.name.startsWith("jakiro_")) {
      var f = m.getSetParticleFowProperties();
      int end = p.name.startsWith("jakiro_dual_breath") ? 3 : 1;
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
      if (p.name.startsWith("jakiro_dual_breath")) {
        // CP2 expands repeatedly, including twice in the first packet.
        if (i == 2 && p.width == 0 && v.getX() == v.getY()) p.width = v.getX();
        if (i == 4) p.speed = v.getX() - 1;
      } else if ("jakiro_ice_path".equals(p.name) || p.name.startsWith("jakiro_macropyre")) {
        if (i == 2) {
          p.speed = v.getX();
          p.ux = v.getZ();
        }
        if (i == 4 && v.getX() == v.getY()) p.width = v.getX();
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
      if (i == 2 && v.getX() == v.getY() && !p.name.startsWith("jakiro_dual_breath"))
        p.width = v.getX();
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
    if (FROST.equals(p.name)
        || HEAT.equals(p.name)
        || "jakiro_ice_path".equals(p.name)
        || "jakiro_macropyre".equals(p.name)
        || ICE_EDGE.equals(p.name)) {
      jakiroAxis(id, p, tick);
      return true;
    }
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
