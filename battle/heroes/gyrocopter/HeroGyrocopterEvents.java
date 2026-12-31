package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.nio.ByteOrder;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.processor.runner.Context;

/** Match-local evidence and event handlers for gyrocopter. */
final class HeroGyrocopterEvents {
  private static final int ORDER_TICKS = 90;
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattleCommands commands;
  private final BattleCastIndex castIndex;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleParticles effects;
  private final BattleRegions areaRows;
  private final BattleIntervals intervals;
  private final BattleAttributes traits;
  private final BattleUnitEvents unitFilters;

  static void install(BattleRegistry registry) {
    new HeroGyrocopterEvents(registry);
  }

  private HeroGyrocopterEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    commands = registry.require(BattleCommands.class);
    castIndex = registry.require(BattleCastIndex.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    effects = registry.require(BattleParticles.class);
    areaRows = registry.require(BattleRegions.class);
    intervals = registry.require(BattleIntervals.class);
    traits = registry.require(BattleAttributes.class);
    unitFilters = registry.require(BattleUnitEvents.class);
    registry.require(BattleCycle.class).reset.on("gyrocopter", 0, this::reset);
    registry
        .require(BattleObjectEvents.class)
        .afterParticles
        .on("gyrocopter", 30, this::afterParticles);
    registry.require(BattleEntityEvents.class).sound.on("gyrocopter", this::sound);
    registry.require(BattleTableEvents.class).ended.on("gyrocopter", this::ended);
    registry.require(BattleModifierEvents.class).carrier.on("gyrocopter", this::carrier);
    registry.require(BattleModifierEvents.class).unit.on("gyrocopter", this::unit);
    registry.require(BattleUnitEvents.class).spawn.on("gyrocopter", this::spawn);
    registry.require(BattleParticleEvents.class).advance.on("gyrocopter", this::advanceParticle);
  }

  private static final String CALL_DOWN = "gyrocopter_call_down",
      CALL_DOWN_MARKER = "gyro_calldown_marker",
      CALL_DOWN_THINKER = "modifier_gyrocopter_call_down_thinker";
  private static final int CALL_DOWN_IMPACT_SOUND = (int) 4144497953L;

  private record CallDownMarker(int source, int time, Point center, int radius) {}

  private record CallDownSound(int tick, int index, Point center) {}

  private final List<CallDownMarker> callDownMarkers = new ArrayList<>();
  private final List<Modifier> callDownEnds = new ArrayList<>();
  private final List<CallDownSound> callDownSounds = new ArrayList<>();

  private void callDownSound(
      Context ctx, skadistats.clarity.wire.shared.s2.proto.S2GameEvents.CMsgSosStartSoundEvent m) {
    if (!rules.enabled(CALL_DOWN) || !m.hasSourceEntityIndex()) return;
    Point center = soundPoint(m);
    if (center != null)
      callDownSounds.add(new CallDownSound(ctx.getTick(), m.getSourceEntityIndex(), center));
  }

  private void callDownMarker(Particle p) {
    if (!rules.enabled(CALL_DOWN)
        || !good(p.caster)
        || p.origin == null
        || !Float.isFinite(p.rx)
        || p.rx < 300
        || p.rx > 1200
        || p.rx != -p.ry
        || p.rx != -p.rz
        || Math.round(p.rx) != p.rx) return;
    callDownMarkers.add(new CallDownMarker(p.caster, input.now, p.origin, (int) p.rx));
    p.used = true;
  }

  private void resolveCallDown(int tick) throws IOException {
    if (callDownMarkers.isEmpty() && callDownEnds.isEmpty() && callDownSounds.isEmpty()) return;
    for (CallDownSound sound : callDownSounds) {
      if (sound.tick != tick) continue;
      Modifier thinker = null;
      for (Modifier end : callDownEnds) {
        if ((end.parent() & 0x3fff) != sound.index) continue;
        if (thinker != null) {
          thinker = null;
          break;
        }
        thinker = end;
      }
      if (thinker == null) continue;
      CallDownMarker chosen = null;
      for (CallDownMarker marker : callDownMarkers) {
        // A match must share the source, space and warning-to-impact
        // delay. The delay bounds reject stale markers, never supply
        // the impact itself.
        if (marker.source != thinker.caster()
            || Math.abs(input.now - marker.time - 2000) > 150
            || !marker.center.near(sound.center)) continue;
        if (chosen != null) {
          chosen = null;
          break;
        }
        chosen = marker;
      }
      if (chosen == null) {
        journal.note("callDownNoMarker");
        continue;
      }
      Cast cast = null;
      for (Iterator<Cast> it = castIndex.recent.descendingIterator(); it.hasNext(); ) {
        Cast c = it.next();
        if (input.now - c.time() > 4500) break;
        if (!CALL_DOWN.equals(c.key())
            || c.source() != chosen.source
            || good(c.ability()) && c.ability() != thinker.ability()) continue;
        int dt = chosen.time - c.time(), ordinal = Math.round(dt / 1000f);
        if (ordinal < 0 || ordinal > 2 || Math.abs(dt - ordinal * 1000) > 150) continue;
        if (cast != null) {
          cast = null;
          break;
        }
        cast = c;
      }
      callDownMarkers.remove(chosen);
      if (cast == null) {
        journal.note("callDownNoCast");
        continue;
      }
      int start = Math.max(cast.time(), chosen.time), impact = input.now;
      int proof =
          BattleRules.ENTITY
              | BattleRules.PARTICLE
              | BattleRules.SIZE
              | BattleRules.SPECIAL
              | BattleRules.WARNING;
      journal.add(
          journal.regions,
          start,
          impact + 480,
          cast.id(),
          thinker.parent(),
          chosen.center.x(),
          chosen.center.y(),
          chosen.radius,
          0,
          0,
          proof,
          impact,
          List.of(),
          List.of(),
          BattleRules.RING,
          start,
          thinker.serial(),
          0,
          0,
          start,
          Math.round(chosen.center.distance(sound.center) * 1000),
          chosen.radius,
          chosen.radius,
          chosen.time,
          impact,
          cast.clickError(chosen.center));
    }
    callDownMarkers.removeIf(m -> input.now - m.time > 2200);
    callDownEnds.clear();
    callDownSounds.clear();
  }

  private void reset() {
    callDownMarkers.clear();
    callDownEnds.clear();
    callDownSounds.clear();
  }

  private void afterParticles(int tick) throws IOException {
    resolveCallDown(tick);
  }

  private void sound(
      Context ctx, skadistats.clarity.wire.shared.s2.proto.S2GameEvents.CMsgSosStartSoundEvent m) {
    if (m.getSoundeventHash() == CALL_DOWN_IMPACT_SOUND) {
      callDownSound(ctx, m);
      return;
    }
  }

  private void ended(Modifier old) {
    if (CALL_DOWN_THINKER.equals(old.name()) && rules.enabled(CALL_DOWN)) callDownEnds.add(old);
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
      journal.add(journal.links, row);
      intervals.heroEffects.put(m.serial(), row);
    }
  }

  private void unit(Modifier m, int tick, Cast c, Entity parent, String unit) throws IOException {
    if (c == null || c.source() != m.caster() || input.now - c.time() > 4500) return;
    if (CALL_DOWN.equals(c.key())) return;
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
    if (CALL_DOWN_MARKER.equals(p.name)) {
      callDownMarker(p);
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

  private static Point soundPoint(
      skadistats.clarity.wire.shared.s2.proto.S2GameEvents.CMsgSosStartSoundEvent m) {
    // SOS packed parameter vector: tag 0x5a7cce4d, vector type 10,
    // uint16 little-endian payload size 12, then three float32 coordinates.
    // Only decode this exact shape for recognised sound events.
    var params = m.getPackedParams().asReadOnlyByteBuffer().order(ByteOrder.LITTLE_ENDIAN);
    if (params.remaining() != 19
        || params.getInt() != 0x5a7cce4d
        || params.get() != 10
        || params.getShort() != 12) return null;
    return world(params.getFloat(), params.getFloat());
  }
}
