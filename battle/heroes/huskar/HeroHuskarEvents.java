package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleLinkIndex.Connection;
import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.wire.shared.demo.proto.DemoUserMessages.CUserMsg_ParticleManager;

/** Match-local evidence and event handlers for huskar. */
final class HeroHuskarEvents {
  private static final int ORDER_TICKS = 90;
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattlePositions actors;
  private final BattleCommands commands;
  private final BattleCastIndex castIndex;
  private final BattleStatusInput tablesIn;
  private final BattleLaunchInput launchData;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleParticles effects;
  private final BattleRegions areaRows;
  private final BattleLinkIndex beams;
  private final BattleMotionIndex forceIndex;
  private final BattleAttributes traits;

  static void install(BattleRegistry registry) {
    new HeroHuskarEvents(registry);
  }

  private HeroHuskarEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    actors = registry.require(BattlePositions.class);
    commands = registry.require(BattleCommands.class);
    castIndex = registry.require(BattleCastIndex.class);
    tablesIn = registry.require(BattleStatusInput.class);
    launchData = registry.require(BattleLaunchInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    effects = registry.require(BattleParticles.class);
    areaRows = registry.require(BattleRegions.class);
    beams = registry.require(BattleLinkIndex.class);
    forceIndex = registry.require(BattleMotionIndex.class);
    traits = registry.require(BattleAttributes.class);
    registry.require(BattleModifierEvents.class).move.on("huskar", this::move);
    registry.require(BattleControllerEvents.class).ended.on("huskar", this::ended);
    registry.require(BattleLinkEvents.class).observed.on("huskar", this::observed);
    registry.require(BattleParticleEvents.class).control.on("huskar", this::control);
    registry.require(BattleParticleEvents.class).advance.on("huskar", this::advanceParticle);
  }

  private static final String INNER = "huskar_inner_fire";

  private void move(Modifier m, int tick, int j, Cast c) throws IOException {
    if (c.source() != m.caster() || m.isAura() || !rules.enabled(c.key())) return;
    boolean knock =
        INNER.equals(c.key())
            && "modifier_huskar_inner_fire_knockback".equals(m.name())
            && c.ability() == m.ability()
            && c.source() != m.parent()
            && c.tick() == tick;
    Point startPos = actors.previous[j] == null ? null : position(game.hero(j));
    if ((knock) && startPos != null) {
      Point origin = startPos, requested = null;
      forceIndex.forced.put(
          m.serial(), new Motion(c, j, c.time(), origin, input.mask(game.hero(j)), requested));
    }
  }

  private boolean ended(int serial, Motion m, int tick) throws IOException {
    boolean ended = tablesIn.endedMods.contains(serial);
    int end = input.now;
    if (!ended && input.now - m.start() < 6000) return false;
    Entity hero = game.hero(m.target());
    Point p = position(hero);
    if (p == null || m.from().distance(p) < 1 || !tablesIn.endedMods.contains(serial)) return true;
    if (INNER.equals(m.cast().key())
        && (input.now <= m.start()
            || m.from().distance(p) > 650
            || input.slot(handle(hero)) != m.target())) return true;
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

  private final class Leap extends Connection {
    Leap(Cast cast, int serial) {
      super(cast, serial);
    }

    public void truncate() throws IOException {
      close(input.now + 1, true);
    }

    @Override
    void close(int end, boolean clipped) throws IOException {
      if (target != 0 && end > started) {
        journal.add(
            beams.connections,
            started,
            end,
            cast.id(),
            target,
            targetSlot,
            serial,
            recipient,
            tick,
            marker,
            clipped ? 1 : 0);
      }
      target = 0;
    }

    void attach(int t, int handle, int status) throws IOException {
      // A new target can arrive a packet before the previous one's
      // modifier is removed. Retire the old leg at the switch.
      close(input.now, false);
      target = handle;
      recipient = status;
      tick = t;
      targetSlot = input.slot(handle);
      started = Math.max(input.now, cast.time());
      marker = 0;
    }

    boolean matches(Launch l) {
      if (l.attack()
          || l.source() != 0
          || l.ability() != 0
          || !l.resource().isEmpty()
          || l.origin() == null
          || l.id() <= 0
          || l.target() == cast.source()
          || target != 0 && target != l.target()) return false;
      if (cast.key().equals("huskar_life_break")) {
        Entity victim = input.entity(l.target());
        if (l.speed() != 1200
            || victim == null
            || (good(cast.target())
                ? cast.target() != l.target()
                : !BattleRules.sameUnit(cast.targetName(), input.definition(victim))
                    && !BattleRules.targetMatches(
                        cast.targetName(),
                        game.unitName(victim),
                        integer(n(victim, "m_iTeamNum"), 0)))) return false;
      }
      Point p = position(input.entity(cast.source()));
      return p != null && p.distance(l.origin()) <= 64;
    }

    boolean retire() throws IOException {
      if (tablesIn.endedMods.contains(serial) || tablesIn.deleted.contains(cast.source())) {
        close(input.now, false);
        return true;
      } else if (target != 0
          && (tablesIn.endedMods.contains(recipient) || tablesIn.deleted.contains(target))) {
        close(input.now, false);
      }

      return false;
    }

    void inspect(Modifier m, int tick) throws IOException {
      if (m.caster() != cast.source()
          || m.caster() == m.parent()
          || tablesIn.endedMods.contains(m.serial())
          || !BattleRules.connectionTarget(cast.key(), m.name())) return;
      attach(tick, m.parent(), m.serial());
    }

    void launches(int tick) throws IOException {
      if (cast.tick() != tick) return;
      Launch found = null;
      for (Launch l : launchData.launches)
        if (matches(l)) {
          if (found != null) {
            found = null;
            break;
          }
          found = l;
        }
      if (found == null) return;
      boolean shared = false;
      for (Connection other : beams.connecting.values())
        if (other != this
            && (other.cast.tick() == tick || other.tick == tick)
            && other.matches(found)) {
          shared = true;
          break;
        }
      if (shared) return;
      attach(tick, found.target(), 0);
      marker = found.id();
      beams.movementMarkers.add(found);
    }
  }

  private void observed(Modifier m, int tick, String key) throws IOException {
    if (m.caster() != m.parent() || tablesIn.endedMods.contains(m.serial())) return;
    if (key == null || !rules.enabled(key)) return;
    Cast c = castIndex.byAbility.get(m.ability());
    if (c == null
        || !c.key().equals(key)
        || c.slot() < 0
        || c.source() != m.caster()
        || c.tick() != tick) return;
    Connection old = beams.connecting.put(c.ability(), new Leap(c, m.serial()));
    if (old != null) old.close(input.now, false);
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
      if (i == 1 && INNER.equals(p.name)) p.width = v.getX();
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
    if (INNER.equals(p.name) && good(p.caster)) {
      String skill = INNER;
      if (!rules.enabled(skill)) return;
      Point center = p.origin;
      Cast c = castIndex.closest(skill, p.caster, 0, 100);
      if (c != null && c.slot() >= 0 && center != null && p.width >= 425 && p.width <= 1500) {
        int proof =
            BattleRules.INSTANT | BattleRules.PARTICLE | BattleRules.SPECIAL | BattleRules.SIZE;
        journal.add(
            journal.regions,
            c.time(),
            c.time(),
            c.id(),
            0,
            center.x(),
            center.y(),
            Math.round(p.width),
            0,
            c.mask(),
            proof,
            c.time(),
            List.of(),
            List.of(),
            0,
            c.time(),
            id,
            0,
            0,
            c.time(),
            -1,
            p.width,
            traits.radius(c),
            input.now,
            input.now,
            c.clickError(center));
        p.used = true;
      }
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
