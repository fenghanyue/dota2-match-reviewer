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
import skadistats.clarity.wire.shared.demo.proto.DemoUserMessages.CUserMsg_ParticleManager;

/** Match-local evidence and event handlers for windrunner. */
final class HeroWindrunnerEvents {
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
    new HeroWindrunnerEvents(registry);
  }

  private HeroWindrunnerEvents(BattleRegistry registry) {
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
    registry.require(BattleCycle.class).reset.on("windrunner", 0, this::reset);
    registry
        .require(BattleObjectEvents.class)
        .beforeStates
        .on("windrunner", 50, this::beforeStates);
    registry.require(BattleCompletion.class).targetRows.on("windrunner", 10, this::targetRows);
    registry.require(BattleTableEvents.class).refresh.on("windrunner", this::refresh);
    registry.require(BattleTableEvents.class).forget.on("windrunner", this::forget);
    registry.require(BattleModifierEvents.class).consume.on("windrunner", 310, this::consume);
    registry.require(BattleParticleEvents.class).control.on("windrunner", this::control);
    registry.require(BattleParticleEvents.class).advance.on("windrunner", this::advanceParticle);
  }

  private static final String WR_SHACKLE = "windrunner_shackleshot",
      WR_PAIR = WR_SHACKLE + "_pair",
      WR_CONTROL = "modifier_windrunner_shackle_shot",
      WR_RUN = "windrunner_windrun",
      WR_FOCUS = "windrunner_focusfire",
      WR_GALE = "windrunner_gale_force";
  private final Map<Integer, Float> windTimes = new HashMap<>();
  private final List<WindTarget> windLive = new ArrayList<>();
  private final List<Object[]> windTargets = new ArrayList<>();

  // A pair has two independent controls. The tree variant supplies a
  // world-space CP1 instead of a second handle. Focus Fire uses the same
  // two-endpoint visibility samples but only one self-buff lifetime.
  private final class WindTarget {
    final Cast cast;
    final int kind, from, first, second, one, two, serial, peer;
    final Point tree;
    final List<Integer> track = new ArrayList<>();

    WindTarget(Cast c, int type, int at, Modifier m, int target, int other, Point point) {
      cast = c;
      kind = type;
      from = at;
      first = m.parent();
      second = target;
      one = input.slot(first);
      two = input.slot(target);
      serial = m.serial();
      peer = other;
      tree = point;
    }

    boolean sample() throws IOException {
      Entity a = input.entity(first), b = input.entity(second);
      if (tablesIn.endedMods.contains(serial)
          || peer != 0 && tablesIn.endedMods.contains(peer)
          || integer(n(a, "m_iHealth"), 0) <= 0
          || tree == null && integer(n(b, "m_iHealth"), 0) <= 0) return false;
      Point p = position(a), q = tree != null ? tree : position(b);
      if (p == null || q == null) return false;
      int m = input.mask(a), v = input.mask(b), i = track.size() - 7;
      // Hero motion already has its own indexed path. Save changes
      // of visibility for both ends, and actual nonhero movement.
      if (i >= 0
          && (input.now <= track.get(i)
              || track.get(i + 3) == m
                  && track.get(i + 6) == v
                  && (one >= 0 || track.get(i + 1) == x(p) && track.get(i + 2) == y(p))
                  && (two >= 0 || track.get(i + 4) == x(q) && track.get(i + 5) == y(q))))
        return true;
      journal.point();
      Collections.addAll(track, i < 0 ? from : input.now, x(p), y(p), m, x(q), y(q), v);
      return true;
    }

    void close(int end) throws IOException {
      trimAfter(track, 7, end - 1);
      if (end > from && !track.isEmpty())
        journal.add(
            windTargets, from, end, cast.id(), kind, first, one, serial, second, two, peer, track);
    }
  }

  private boolean windState(Modifier m, int j) throws IOException {
    if (j < 0 || m.isAura() || m.duration() <= 0) return false;
    String k =
        switch (m.name()) {
          case WR_CONTROL, "modifier_stunned" -> WR_SHACKLE;
          case "modifier_" + WR_RUN -> WR_RUN;
          case "modifier_" + WR_FOCUS -> WR_FOCUS;
          default -> null;
        };
    int owner = input.slot(m.caster());
    if (k == null
        || owner < 0
        || !"windrunner".equals(game.heroName(owner))
        || !rules.enabled(k)
        || !k.equals(input.spell(input.entity(m.ability())))
        || (k.equals(WR_SHACKLE) ? m.parent() == m.caster() : m.parent() != m.caster()))
      return false;
    Cast c = castIndex.byAbility.get(m.ability());
    boolean self =
        owner == j
            && c != null
            && c.source() == m.caster()
            && k.equals(c.key())
            && Math.abs(input.now - c.time()) <= 70;
    Object[] previous = intervals.heroEffects.get(m.serial());
    int at = self ? c.time() : input.now, duration = m.duration();
    if (previous != null) {
      previous[9] = at;
      Float creation = windTimes.get(m.serial());
      if (creation != null)
        duration = Math.max(0, m.duration() + millis(creation - game.startTime()) - at);
    }
    Object[] row =
        a(
            at,
            j,
            journal.key(m.name()),
            owner,
            m.aura(),
            m.serial(),
            m.parent(),
            m.caster(),
            journal.key(k),
            -1,
            duration,
            m.ability(),
            input.mask(input.entity(m.parent())) & input.mask(input.entity(m.caster())));
    journal.add(journal.links, row);
    intervals.heroEffects.put(m.serial(), row);
    if (self && WR_FOCUS.equals(k)) {
      for (var it = windLive.iterator(); it.hasNext(); ) {
        WindTarget old = it.next();
        if (old.kind == 2 && old.first == m.parent()) {
          old.close(at);
          it.remove();
        }
      }
      if (good(c.target()) && c.target() != m.parent() && (c.flags() & (32 | 128)) == 0)
        windLive.add(new WindTarget(c, 2, at, m, c.target(), 0, null));
    }
    return true;
  }

  private void windPair(Modifier m) {
    Cast c = castIndex.byAbility.get(m.ability());
    if (c == null
        || c.source() != m.caster()
        || !WR_SHACKLE.equals(c.key())
        || c.slot() < 0
        || !"windrunner".equals(game.heroName(c.slot()))
        || (int) journal.casts.get(c.id())[7] != m.parent()
        || input.now - c.time() > 3500
        || input.now < c.time()
        || !rules.enabled(c.key())) return;
    Particle pair = null;
    for (Particle p : effects.particles.values())
      if (p.age == 0
          && p.caster == m.caster()
          && p.owner == m.parent()
          && (WR_PAIR.equals(p.name) || (WR_PAIR + "_tree").equals(p.name))) {
        if (pair != null) return;
        pair = p;
      }
    if (pair == null) return;
    Float creation = windTimes.get(m.serial());
    int at = creation == null ? input.now : millis(creation - game.startTime());
    if (at < c.time() || Math.abs(input.now - at) > 70) at = input.now;
    if (pair.name.equals(WR_PAIR + "_tree")) {
      if (pair.end != null) windLive.add(new WindTarget(c, 0, at, m, 0, 0, pair.end));
      return;
    }
    if (!good(pair.victim) || pair.victim == m.parent()) return;
    for (Modifier target : tablesIn.pendingMods)
      if (target.parent() == pair.victim
          && target.caster() == m.caster()
          && target.ability() == m.ability()
          && WR_CONTROL.equals(target.name())
          && !target.isAura()
          && !tablesIn.endedMods.contains(target.serial())) {
        windLive.add(new WindTarget(c, 1, at, m, target.parent(), target.serial(), null));
        return;
      }
  }

  private void updateWindTargets() throws IOException {
    for (var it = windLive.iterator(); it.hasNext(); ) {
      WindTarget w = it.next();
      if (!w.sample()) {
        w.close(input.now);
        it.remove();
      }
    }
  }

  // The owner's CP3 rotates the particle's local Y axis. Check against
  // the same unit's paired vector and point orders, including very short
  // drags. The caster-to-center vector is unrelated to this direction.
  private void galeAxis(Area z, Particle p) {
    Cast c = z.cast;
    if (!WR_GALE.equals(c.key())
        || !rules.enabled(c.key())
        || !(WR_GALE + "_owner").equals(p.name)
        || p.caster != c.source()
        || p.origin == null
        || !p.origin.near(z.center)
        || p.age != 0
        || z.packetStart != input.now
        || Math.abs(Math.hypot(p.ux, p.uy) - 1) > .001) return;
    Order vector = null;
    for (Order o : commands.orders) {
      if (o.source() != c.source()
          || o.ability() != c.ability()
          || o.point() == null
          || o.tick() > c.tick()
          || c.tick() - o.tick() > ORDER_TICKS) continue;
      if (o.type() == 30) vector = o;
      if (o.type() != 5
          || vector == null
          || vector.tick() != o.tick()
          || vector.sequence() + 1 != o.sequence()
          || !p.origin.near(o.point())) continue;
      double dx = vector.point().x() - o.point().x(),
          dy = vector.point().y() - o.point().y(),
          len = Math.hypot(dx, dy);
      if (len < .1 || dx * p.ux + dy * p.uy < .999 * len) continue;
      z.axisEnd = position(z.center.x() + z.radius * p.ux, z.center.y() + z.radius * p.uy);
      if (z.axisEnd != null) {
        z.evidence |= BattleRules.VECTOR;
        z.radiusAt = z.from;
      }
      return;
    }
  }

  private void reset() {
    windLive.clear();
    windTimes.clear();
  }

  private void beforeStates(int tick) throws IOException {
    updateWindTargets();
  }

  private void targetRows(Map<String, Object> out) throws IOException {
    for (WindTarget w : windLive) w.close(input.now + 1);
    if (game.heroNames().contains("windrunner")
        && rules.enabled(WR_SHACKLE)
        && rules.enabled(WR_FOCUS)) out.put("windTargets", windTargets);
  }

  private boolean refresh(int id, String k, CDOTAModifierBuffTableEntry entry, Modifier old) {
    if (entry != null && WR_CONTROL.equals(k) && entry.hasCreationTime())
      windTimes.put(entry.getSerialNum(), entry.getCreationTime());
    if (entry != null
        && (("modifier_" + WR_RUN).equals(k) || ("modifier_" + WR_FOCUS).equals(k))
        && entry.hasCreationTime()
        && entry.hasDuration()) {
      Float before = windTimes.put(entry.getSerialNum(), entry.getCreationTime());
      if (old != null
          && old.serial() == entry.getSerialNum()
          && old.parent() == entry.getParent()
          && before != null
          && (entry.getCreationTime() > before + .01f
              || old.duration() != millis(entry.getDuration()))) {
        Modifier next =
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
        tablesIn.modifiers.put(id, next);
        tablesIn.pendingMods.add(next);
        return true;
      }
    }
    return false;
  }

  private void forget(Modifier old) {
    windTimes.remove(old.serial());
  }

  private boolean consume(Modifier m, int tick, int j) throws IOException {
    if (WR_CONTROL.equals(m.name()) && !m.isAura()) windPair(m);
    return windState(m, j);
  }

  private void control(Particle p, CUserMsg_ParticleManager m) {
    if (m.hasUpdateParticleTransform()) {
      var cp = m.getUpdateParticleTransform();
      if (cp.getControlPoint() == 3 && (WR_GALE + "_owner").equals(p.name) && cp.hasOrientation()) {
        var q = cp.getOrientation();
        p.ux = -2 * q.getZ() * q.getW();
        p.uy = 1 - 2 * q.getZ() * q.getZ();
      }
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
      if (WR_GALE.equals(z.cast.key())) galeAxis(z, p);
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
