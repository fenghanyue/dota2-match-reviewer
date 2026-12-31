package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.wire.shared.demo.proto.DemoUserMessages.CUserMsg_ParticleManager;

/** Match-local evidence and event handlers for phoenix. */
final class HeroPhoenixEvents {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattlePositions actors;
  private final BattleCastIndex castIndex;
  private final BattleStatusInput tablesIn;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleParticles effects;
  private final BattleRegions areaRows;
  private final BattleIntervals intervals;
  private final BattleAttributes traits;

  static void install(BattleRegistry registry) {
    new HeroPhoenixEvents(registry);
  }

  private HeroPhoenixEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    actors = registry.require(BattlePositions.class);
    castIndex = registry.require(BattleCastIndex.class);
    tablesIn = registry.require(BattleStatusInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    effects = registry.require(BattleParticles.class);
    areaRows = registry.require(BattleRegions.class);
    intervals = registry.require(BattleIntervals.class);
    traits = registry.require(BattleAttributes.class);
    registry.require(BattleCycle.class).openingSlots.on("phoenix", 0, this::openingSlots);
    registry
        .require(BattleObjectEvents.class)
        .afterModifiers
        .on("phoenix", 10, this::afterModifiers);
    registry
        .require(BattleCompletion.class)
        .openBeforeAreas
        .on("phoenix", 10, this::openBeforeAreas);
    registry.require(BattleCompletion.class).unitRows.on("phoenix", 80, this::unitRows);
    registry.require(BattleModifierEvents.class).consume.on("phoenix", 20, this::consume);
    registry.require(BattleUnitEvents.class).spawn.on("phoenix", this::spawn);
    registry.require(BattleParticleEvents.class).create.on("phoenix", this::create);
    registry.require(BattleParticleEvents.class).observed.on("phoenix", 0, this::observed);
    registry.require(BattleParticleEvents.class).control.on("phoenix", this::control);
    registry.require(BattleTableEvents.class).endAt.on("phoenix", this::endAt);
  }

  private static final String PH_DIVE = "phoenix_icarus_dive",
      PH_RAY = "phoenix_sun_ray",
      PH_RAY_FX = "phoenix_sunray",
      PH_NOVA = "phoenix_supernova",
      PH_FIRE = "phoenix_launch_fire_spirit",
      PH_FIRE_LAUNCH = "phoenix_fire_spirit_launch",
      PH_FIRE_GROUND = "phoenix_fire_spirit_ground",
      PH_REBORN = "phoenix_supernova_reborn",
      PH_BROKEN = "phoenix_supernova_death";
  private final List<Object[]> phoenixCues = new ArrayList<>();
  private final Map<Integer, PhoenixCue> phoenixDives = new HashMap<>(),
      phoenixEggs = new HashMap<>();
  private final Map<Integer, PhoenixRay> phoenixRays = new HashMap<>();
  private final ArrayDeque<PhoenixSpirit> phoenixSpirits = new ArrayDeque<>();
  private int phoenixSlot = -1;

  private record PhoenixSpirit(Cast cast, Point point) {}

  private final class PhoenixCue {
    final int from, kind, actor, cast, handle, serial, normal, radius, other;
    final List<Integer> track = new ArrayList<>();

    PhoenixCue(
        int from,
        int kind,
        int actor,
        int cast,
        int handle,
        int serial,
        int normal,
        int radius,
        int other) {
      this.from = from;
      this.kind = kind;
      this.actor = actor;
      this.cast = cast;
      this.handle = handle;
      this.serial = serial;
      this.normal = normal;
      this.radius = radius;
      this.other = other;
    }

    int maxEggHits;

    int last(int offset) {
      return track.isEmpty() ? 0 : track.get(track.size() - 6 + offset);
    }

    Point point() {
      return position(last(1), last(2));
    }

    void sample(int time, Point pt, int vis, int a, int b) throws IOException {
      if (pt == null || time < from || !track.isEmpty() && time < last(0)) return;
      int x = pt.ix(), y = pt.iy();
      if (!track.isEmpty() && time == last(0)) {
        int j = track.size() - 6;
        track.set(j + 1, x);
        track.set(j + 2, y);
        track.set(j + 3, vis);
        track.set(j + 4, a);
        track.set(j + 5, b);
        return;
      }
      if (!track.isEmpty()
          && last(1) == x
          && last(2) == y
          && last(3) == vis
          && last(4) == a
          && last(5) == b) return;
      journal.point();
      track.add(time);
      track.add(x);
      track.add(y);
      track.add(vis);
      track.add(a);
      track.add(b);
    }

    void close(int end, int result) throws IOException {
      trimAfter(track, 6, end - 1);
      if (!track.isEmpty() && end > from)
        journal.add(
            phoenixCues,
            from,
            end,
            kind,
            cast,
            actor,
            handle,
            normal,
            radius,
            other,
            result,
            track);
    }
  }

  // Particle control points are valid before the combat log timestamp. Keep every
  // sample, but a ray must never refer to a cast which has yet to happen.
  static int rayReference(Cast cast, int start) {
    return cast != null && cast.time() <= start ? cast.id() : -1;
  }

  private static final class PhoenixRay {
    final int source, from;
    int originUnit, tipUnit, visRadius;
    Point origin, tip;
    PhoenixCue cue;

    PhoenixRay(int source, int from) {
      this.source = source;
      this.from = from;
    }
  }

  private void phoenixRayParticle(int id, CUserMsg_ParticleManager m) {
    // Unlike a nominal ray reconstructed from the cast cursor, these control
    // points move with the head and with the invisible endpoint thinker.
    PhoenixRay r = phoenixRays.get(id);
    if (r == null) return;
    if (m.hasUpdateParticleEnt()) {
      var p = m.getUpdateParticleEnt();
      if (p.getControlPoint() == 0) r.originUnit = p.getEntityHandle();
      else if (p.getControlPoint() == 1) r.tipUnit = p.getEntityHandle();
    } else if (m.hasUpdateParticleFallback()) {
      var p = m.getUpdateParticleFallback();
      if (!p.hasPosition()) return;
      Point pt = world(p.getPosition().getX(), p.getPosition().getY());
      if (p.getControlPoint() == 0) r.origin = pt;
      else if (p.getControlPoint() == 1) r.tip = pt;
    } else if (m.hasSetParticleFowProperties()) {
      var p = m.getSetParticleFowProperties();
      if (p.getFowControlPoint() == 0
          && p.getFowControlPoint2() == 1
          && p.getFowRadius() > 0
          && p.getFowRadius() < 800) r.visRadius = Math.round(p.getFowRadius());
    }
  }

  private Cast phoenixCast(String key, int source, int ability, int window) {
    Cast c = castIndex.closest(key, source, ability, window);
    return c != null && c.slot() == phoenixSlot && c.source() == source && (c.flags() & 33) == 0
        ? c
        : null;
  }

  private boolean phoenixModifier(Modifier m, int tick) throws IOException {
    if (phoenixSlot < 0 || m.caster() != handle(game.hero(phoenixSlot)) || m.isAura()) return false;
    if (m.name().equals("modifier_" + PH_DIVE)
        && m.parent() == m.caster()
        && rules.enabled(PH_DIVE)) {
      Cast c = phoenixCast(PH_DIVE, m.caster(), m.ability(), 160);
      if (c != null && m.duration() > 0 && m.duration() <= 10000) {
        PhoenixCue z =
            new PhoenixCue(
                c.time(), 0, c.slot(), c.id(), m.parent(), m.serial(), m.duration(), 0, -1);
        // The previous packet is the release point only when we still have
        // the same entity and the first displacement was not a teleport.
        Point first = position(input.entity(m.parent())), prior = actors.previous[c.slot()];
        if (first != null
            && prior != null
            && actors.previousHeroHandle[c.slot()] == m.parent()
            && prior.distance(first) < 150)
          z.sample(c.time(), prior, actors.previousHeroMask[c.slot()], 0, 0);
        else z.sample(c.time(), first, input.mask(input.entity(m.parent())), 0, 0);
        phoenixDives.put(m.serial(), z);
      }
      return true;
    }
    if (m.name().equals("modifier_phoenix_sun")
        && rules.enabled(PH_NOVA)
        && "npc_dota_phoenix_sun".equals(input.definition(input.entity(m.parent())))
        && m.duration() > 0
        && m.duration() <= 15000) {
      Cast c = phoenixCast(PH_NOVA, m.caster(), m.ability(), 160);
      if (c != null) {
        int other = -1;
        for (Modifier p : tablesIn.pendingMods)
          if (p.parent() != m.caster()
              && p.caster() == m.caster()
              && p.ability() == m.ability()
              && p.name().equals("modifier_phoenix_supernova_hiding")
              && input.slot(p.parent()) >= 0) {
            if (other >= 0 && other != input.slot(p.parent())) {
              other = -1;
              break;
            }
            other = input.slot(p.parent());
          }
        PhoenixCue z =
            new PhoenixCue(
                c.time(),
                2,
                c.slot(),
                c.id(),
                m.parent(),
                m.serial(),
                m.duration(),
                1200 + HeroPhoenixDefinition.INSTANCE.areaBonus(traits, c.source()),
                other);
        int rank = Math.min(3, Math.max(1, c.level())) - 1;
        z.maxEggHits = ((c.flags() & 2) != 0 ? new int[] {7, 10, 13} : new int[] {6, 8, 10})[rank];
        if (castIndex
            .talents
            .getOrDefault(c.source(), Set.of())
            .contains("special_bonus_unique_phoenix_1")) z.maxEggHits += 2;
        phoenixEggs.put(m.parent(), z);
      }
      return true;
    }
    if (m.name().equals("modifier_stunned")
        && m.duration() > 0
        && PH_NOVA.equals(input.spell(input.entity(m.ability())))
        && rules.enabled(PH_NOVA)
        && input.slot(m.parent()) >= 0) {
      timedLink(m, input.slot(m.parent()), phoenixSlot, PH_NOVA, tick);
      return true;
    }
    return false;
  }

  private void updatePhoenix(int tick) throws IOException {
    if (phoenixSlot < 0) return;
    int source = handle(game.hero(phoenixSlot));
    for (var it = phoenixDives.values().iterator(); it.hasNext(); ) {
      PhoenixCue z = it.next();
      Entity hero = input.entity(z.handle);
      Point at = position(hero);
      Cast stop = phoenixCast(PH_DIVE + "_stop", source, 0, 100),
          egg = phoenixCast(PH_NOVA, source, 0, 100);
      boolean transformed = egg != null && egg.tick() == tick,
          halted = stop != null && stop.tick() == tick;
      boolean end =
          tablesIn.endedMods.contains(z.serial)
              || tablesIn.deleted.contains(z.handle)
              || transformed
              || halted
              || integer(n(hero, "m_iHealth"), 0) <= 0
              || input.now - z.from > z.normal + 200;
      if (end) {
        if (!transformed && at != null && z.point() != null && at.distance(z.point()) < 190)
          z.sample(Math.max(z.from, input.now - 1), at, input.mask(hero), 0, 0);
        z.close(
            input.now,
            transformed ? 2 : halted ? 1 : Math.abs(input.now - z.from - z.normal) <= 100 ? 0 : 3);
        it.remove();
      } else z.sample(input.now, at, input.mask(hero), 0, 0);
    }
    phoenixSpirits.removeIf(x -> input.now - x.cast.time() > 4500);
    List<Particle> events = null;
    for (Particle p : effects.particles.values())
      if (!p.used
          && (p.name.equals(PH_FIRE_LAUNCH)
              || p.name.equals(PH_FIRE_GROUND)
              || p.name.equals(PH_REBORN)
              || p.name.equals(PH_BROKEN))) {
        if (events == null) events = new ArrayList<>();
        events.add(p);
      }
    if (events != null)
      for (Particle p : events) {
        if (p.name.equals(PH_FIRE_LAUNCH)
            && p.caster == source
            && p.axis != null
            && rules.enabled(PH_FIRE)) {
          Cast c = phoenixCast(PH_FIRE, source, 0, 150);
          if (c != null && phoenixSpirits.stream().noneMatch(x -> x.cast.id() == c.id()))
            phoenixSpirits.add(new PhoenixSpirit(c, p.axis));
          p.used = true;
        }
        if (p.name.equals(PH_FIRE_GROUND)
            && p.caster == source
            && p.origin != null
            && p.end != null
            && rules.enabled(PH_FIRE)) {
          int radius = p.end.ix() - 16384;
          if (radius <= 0 || radius > 900) continue;
          PhoenixSpirit match = null;
          // Ground particle is the impact proof; launch point only identifies
          // which concurrent spirit arrived. Identical endpoints consume FIFO.
          for (PhoenixSpirit q : phoenixSpirits)
            if (q.point.distance(p.origin) < 2f) {
              match = q;
              break;
            }
          if (match == null) continue;
          phoenixSpirits.remove(match);
          int at = Math.max(match.cast.time(), input.now);
          PhoenixCue impact =
              new PhoenixCue(at, 3, phoenixSlot, match.cast.id(), source, 0, 0, radius, -1);
          impact.sample(at, p.origin, 0, 0, 0);
          impact.close(at + 1, 0);
          p.used = true;
        }
      }
    for (var it = phoenixEggs.values().iterator(); it.hasNext(); ) {
      PhoenixCue z = it.next();
      Entity egg = input.entity(z.handle);
      Point pos = position(egg);
      int hp = integer(n(egg, "m_iHealth"), 0),
          max = integer(n(egg, "m_iMaxHealth"), 0),
          vis = input.mask(egg);
      Particle outcome = null;
      if (events != null)
        for (Particle p : events)
          if (!p.used
              && p.origin != null
              && (p.name.equals(PH_BROKEN) && p.caster == z.handle
                  || p.name.equals(PH_REBORN)
                      && p.caster == source
                      && z.point() != null
                      && p.origin.distance(z.point()) < 4)) {
            outcome = p;
            break;
          }
      if (outcome != null
          || tablesIn.endedMods.contains(z.serial)
          || tablesIn.deleted.contains(z.handle)
          || hp <= 0
          || input.now - z.from > z.normal + 200) {
        if (outcome != null) {
          boolean success = PH_REBORN.equals(outcome.name);
          PhoenixCue impact =
              new PhoenixCue(
                  input.now,
                  success ? 4 : 5,
                  phoenixSlot,
                  z.cast,
                  z.handle,
                  0,
                  0,
                  success ? z.radius : 0,
                  z.other);
          impact.sample(input.now, outcome.origin, z.last(3), 0, 0);
          impact.close(input.now + 1, 0);
          outcome.used = true;
        }
        z.close(input.now, 0);
        it.remove();
      } else if (max > 0 && hp <= max) {
        // Replay exposes integer percent HP; invert the published attack
        // count (including Scepter/talent) into quarter-attack units.
        int quanta = z.maxEggHits * 4;
        z.sample(input.now, pos, vis, Math.max(1, Math.round((float) hp * quanta / max)), quanta);
      }
    }
    for (var it = phoenixRays.entrySet().iterator(); it.hasNext(); ) {
      var entry = it.next();
      PhoenixRay r = entry.getValue();
      if (r.source != source) {
        it.remove();
        continue;
      }
      if (effects.endedParticles.contains(entry.getKey()) || input.now - r.from > 12000) {
        if (r.cue != null) r.cue.close(input.now, 0);
        it.remove();
        continue;
      }
      Point origin = r.origin != null ? r.origin : position(input.entity(r.originUnit));
      Point tip = r.tip != null ? r.tip : position(input.entity(r.tipUnit));
      if (origin == null
          || tip == null
          || origin.distance(tip) < 150
          || origin.distance(tip) > 2300) continue;
      PhoenixCue egg =
          phoenixEggs.values().stream()
              .filter(e -> e.point() != null && e.point().distance(origin) < 100)
              .findFirst()
              .orElse(null);
      int vis = egg == null ? input.mask(input.entity(r.originUnit)) : egg.last(3);
      if (r.cue == null) {
        Cast c = phoenixCast(PH_RAY, source, 0, 350);
        r.cue =
            new PhoenixCue(
                input.now,
                1,
                phoenixSlot,
                rayReference(c, input.now),
                source,
                0,
                0,
                r.visRadius,
                -1);
      }
      // Endpoint is routinely a non-public thinker. Only show the beam
      // to enemies when both its origin and endpoint are actually visible.
      r.cue.sample(
          input.now, origin, vis & input.mask(input.entity(r.tipUnit)), tip.ix(), tip.iy());
    }
  }

  private void openingSlots(int t) {
    phoenixSlot = input.slot("phoenix");
  }

  private void afterModifiers(int tick) throws IOException {
    updatePhoenix(tick);
  }

  private void openBeforeAreas() throws IOException {
    for (PhoenixCue z : phoenixDives.values()) z.close(input.now + 1, 3);
    for (PhoenixCue z : phoenixEggs.values()) z.close(input.now + 1, 0);
    for (PhoenixRay r : phoenixRays.values()) if (r.cue != null) r.cue.close(input.now + 1, 0);
  }

  private void unitRows(Map<String, Object> out) throws IOException {
    if (phoenixSlot >= 0) out.put("phoenixCues", phoenixCues);
  }

  private boolean consume(Modifier m, int tick, int j) throws IOException {
    return phoenixModifier(m, tick);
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

  private boolean create(String res, int id, CUserMsg_ParticleManager m) {
    var cr = m.getCreateParticle();
    if (PH_RAY_FX.equals(res)
        && phoenixSlot >= 0
        && rules.enabled(PH_RAY)
        && phoenixRays.size() < 32) {
      int src =
          good(cr.getEntityHandleForModifiers())
              ? cr.getEntityHandleForModifiers()
              : cr.getEntityHandle();
      phoenixRays.put(id, new PhoenixRay(src, input.now));
    }
    return false;
  }

  private void observed(int id, CUserMsg_ParticleManager m) {
    if (!phoenixRays.isEmpty()) phoenixRayParticle(id, m);
  }

  private void control(Particle p, CUserMsg_ParticleManager m) {
    if (m.hasUpdateParticleTransform()) {
      var cp = m.getUpdateParticleTransform();
      int i = cp.getControlPoint();
      if (!cp.hasPosition()) return;
      var v = cp.getPosition();
      if (PH_FIRE_LAUNCH.equals(p.name)) {
        if (i == 2) p.axis = world(v.getX(), v.getY());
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
    intervals.register("phoenix", m);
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
