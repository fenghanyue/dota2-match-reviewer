package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import io.github.fenghanyue.dotareplay.BattleParticles.Shot;
import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.wire.shared.demo.proto.DemoUserMessages.CUserMsg_ParticleManager;

/** Match-local evidence and event handlers for shadow_shaman. */
final class HeroShadowShamanEvents {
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
  private final BattleChannelIndex channelRows;
  private final BattleAttributes traits;
  private final BattleChannelEvents channelsIn;
  private final BattleHitEvents damageIn;

  static void install(BattleRegistry registry) {
    new HeroShadowShamanEvents(registry);
  }

  private HeroShadowShamanEvents(BattleRegistry registry) {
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
    channelRows = registry.require(BattleChannelIndex.class);
    traits = registry.require(BattleAttributes.class);
    channelsIn = registry.require(BattleChannelEvents.class);
    damageIn = registry.require(BattleHitEvents.class);
    registry
        .require(BattleObjectEvents.class)
        .beforeUnits
        .on("shadow_shaman", 30, this::beforeUnits);
    registry
        .require(BattleObjectEvents.class)
        .pendingParticles
        .on("shadow_shaman", 0, this::pendingParticles);
    registry.require(BattleModifierEvents.class).consume.on("shadow_shaman", 380, this::consume);
    registry.require(BattleChannelEvents.class).ongoing.on("shadow_shaman", this::ongoing);
    registry
        .require(BattleChannelEvents.class)
        .channelStart
        .on("shadow_shaman", this::channelStart);
    registry.require(BattleChannelEvents.class).close.on("shadow_shaman", this::close);
    registry.require(BattleChannelEvents.class).mode.on("shadow_shaman", this::mode);
    registry.require(BattleUnitEvents.class).spawn.on("shadow_shaman", this::spawn);
    registry.require(BattleHitEvents.class).observed.on("shadow_shaman", this::observed);
    registry.require(BattleParticleEvents.class).control.on("shadow_shaman", this::control);
    registry.require(BattleParticleEvents.class).advance.on("shadow_shaman", this::advanceParticle);
  }

  private static final String SS = "shadow_shaman_",
      SS_HEX = SS + "voodoo",
      SS_SHACKLES = SS + "shackles",
      SS_FOWL = SS + "fowl_play",
      SS_URN = SS + "urnaconda",
      SS_WARDS = SS + "mass_serpent_ward";
  private static final String SS_HEX_TALENT = "special_bonus_unique_shadow_shaman_7";
  private static final String SS_WARD_MOD = "modifier_shadow_shaman_serpent_ward",
      SS_JAR = "shadowshaman_snake_jar";

  private record ShamanJar(
      int particle, Cast cast, Point launch, Point impact, int expected, int radius) {}

  private final Map<Integer, ShamanJar> shamanJars = new LinkedHashMap<>();

  private void shamanJar(int id, Particle p) {
    if (!rules.enabled(SS_URN)
        || !good(p.caster)
        || p.origin == null
        || p.axis == null
        || !(p.speed > 0 && p.speed <= 2500)
        || p.width != 225) return;
    Cast c = castIndex.closest(SS_URN, p.caster, 0, 170);
    if (c == null || Math.abs(p.created - c.time()) > 100 || shamanJars.containsKey(c.id())) return;
    shamanJars.put(
        c.id(),
        new ShamanJar(id, c, p.origin, p.axis, c.time() + Math.round(p.speed), (int) p.width));
    p.used = true;
  }

  private Cast shamanWard(Entity e, Entity owner) throws IOException {
    int h = e.getHandle(), ownerHandle = owner.getHandle();
    Modifier lifetime = null;
    for (Modifier m : tablesIn.pendingMods)
      if (m.parent() == h && m.caster() == ownerHandle && SS_WARD_MOD.equals(m.name())) {
        if (lifetime != null) return null;
        lifetime = m;
      }
    if (lifetime == null || lifetime.duration() != 15000) {
      // New summoned rows must originate with their actual ordinary
      // cast; do not let an older cast claim a ward of unknown type.
      Cast prev = castIndex.closest(SS_WARDS, ownerHandle, 0, 2000);
      return prev != null
              && (lifetime != null && lifetime.duration() == 45000
                  || Math.abs(input.now - prev.time()) <= 100)
          ? prev
          : null;
    }
    Point at = position(e);
    ShamanJar observed = null;
    if (at != null)
      for (ShamanJar jar : shamanJars.values()) {
        if (jar.cast.source() != ownerHandle
            || Math.abs(input.now - jar.expected) > 135
            || at.distance(jar.impact) > jar.radius) continue;
        if (observed != null) return null;
        observed = jar;
      }
    if (observed == null) return null;
    shamanJars.remove(observed.cast.id());
    Cast c = observed.cast;
    // CP0 and CP5 are the native launch and impact; the spawning
    // modifier and full handle prove arrival and ownership.
    if (observed.launch.distance(observed.impact) > 1 && input.now > c.time())
      finishShot(
          new Shot(
              c,
              c.time(),
              observed.launch,
              observed.impact,
              1000 * observed.launch.distance(observed.impact) / (input.now - c.time()),
              0),
          observed.particle,
          input.now,
          false);
    int proof = BattleRules.PARTICLE | BattleRules.SPECIAL | BattleRules.SIZE | BattleRules.INSTANT;
    journal.add(
        journal.regions,
        input.now,
        input.now,
        c.id(),
        0,
        observed.impact.x(),
        observed.impact.y(),
        observed.radius,
        0,
        input.mask(e),
        proof,
        input.now,
        List.of(),
        List.of(),
        0,
        input.now,
        0,
        0,
        0,
        input.now,
        -1,
        observed.radius,
        observed.radius,
        input.now,
        input.now,
        c.clickError(observed.impact));
    return c;
  }

  private boolean shamanStatus(Modifier m, int target) throws IOException {
    if (target < 0 || m.isAura()) return false;
    String k =
        switch (m.name()) {
          case "modifier_shadow_shaman_shackles" -> SS_SHACKLES;
          case "modifier_shadow_shaman_voodoo" -> SS_HEX;
          case "modifier_shadow_shaman_self_hex", "modifier_shadow_shaman_chicken_speed" -> SS_FOWL;
          default -> null;
        };
    if (k == null || !rules.enabled(k)) return false;
    int actor = input.slot(m.caster());
    if (actor < 0
        || (SS_FOWL.equals(k)
            ? m.caster() != m.parent() || !"shadow_shaman".equals(game.heroName(actor))
            : !k.equals(input.spell(input.entity(m.ability()))))) return false;
    Object[] row =
        a(
            input.now,
            target,
            journal.key(m.name()),
            actor,
            m.aura(),
            m.serial(),
            m.parent(),
            m.caster(),
            journal.key(k),
            -1,
            m.duration(),
            m.ability(),
            input.mask(input.entity(m.parent())) & input.mask(input.entity(m.caster())),
            SS_HEX.equals(k)
                    && castIndex.talents.getOrDefault(m.caster(), Set.of()).contains(SS_HEX_TALENT)
                ? 1
                : 0);
    journal.add(journal.links, row);
    intervals.heroEffects.put(m.serial(), row);
    return true;
  }

  private final Map<Integer, Modifier> shamanChannelTargets = new HashMap<>();
  private final Map<Integer, List<Integer>> shamanChannelTracks = new HashMap<>();
  private static final int SS_SHOCK_PULSE = 8192;

  private void sampleShamanTarget(Channel ch) throws IOException {
    Modifier anchor = shamanChannelTargets.get(ch.cast().ability());
    int h = anchor == null ? ch.cast().target() : anchor.parent();
    if (!good(h) || input.slot(h) >= 0 || endedUnit(h)) return;
    Entity target = input.entity(h);
    Point p = position(target);
    if (p == null) return;
    List<Integer> track =
        shamanChannelTracks.computeIfAbsent(ch.cast().ability(), k -> new ArrayList<>());
    int i = track.size() - 4, vis = input.mask(target);
    if (i >= 0
        && track.get(i + 1) == p.ix()
        && track.get(i + 2) == p.iy()
        && track.get(i + 3) == vis) return;
    journal.point();
    track.add(input.now);
    track.add(p.ix());
    track.add(p.iy());
    track.add(vis);
  }

  private boolean shamanPulse(Log l, int actor) {
    if (actor < 0 || !SS_SHACKLES.equals(l.name()) || !rules.enabled(l.name())) return false;
    int origin = handle(game.hero(actor));
    Cast cast = castIndex.closest(SS_SHACKLES, origin, 0, 6500);
    Channel activeChannel = cast == null ? null : channelRows.openChannels.get(cast.ability());
    if (cast == null
        || !game.hasUpgrade(origin, true)
        || l.time() < cast.time()
        || activeChannel == null && Math.abs(l.time() - cast.time()) > 70) return false;
    // Periodic drain affects only the bound enemy. Same packet real
    // side hits are Scepter shock, not drain; identify pulses to the
    // bound enemy too when their actual per-target particle appears.
    int victim = l.realTarget() ? handle(game.hero(input.slot(l.target()))) : 0;
    int bound = (int) journal.casts.get(cast.id())[7];
    if (!good(bound) || !good(victim)) return false;
    if (bound != victim) return true;
    for (Particle p : effects.particles.values())
      if ("shadowshaman_ether_shock".equals(p.name)
          && p.caster == origin
          && p.victim == victim
          && Math.abs(input.now - p.created) <= 35) return true;
    return false;
  }

  private void beforeUnits(int tick) throws IOException {
    shamanJars.values().removeIf(j -> input.now > j.expected + 135);
  }

  private void pendingParticles(int tick) throws IOException {
    for (var e : effects.particles.entrySet())
      if (!e.getValue().used && SS_JAR.equals(e.getValue().name))
        shamanJar(e.getKey(), e.getValue());
  }

  private boolean consume(Modifier m, int tick, int j) throws IOException {
    if (SS_WARD_MOD.equals(m.name()) && rules.enabled(SS_URN))
      return true; // bind once from the authentic new entity
    return shamanStatus(m, j);
  }

  private void ongoing(int id, Channel ch) throws IOException {
    if (SS_SHACKLES.equals(ch.cast().key())) {
      Modifier anchor = shamanChannelTargets.get(id);
      if (endedUnit(ch.cast().source())
          || anchor != null
              && (tablesIn.endedMods.contains(anchor.serial()) || endedUnit(anchor.parent()))
          || anchor == null && good(ch.cast().target()) && endedUnit(ch.cast().target())) {
        channelsIn.channelEnd(id);
        return;
      }
      sampleShamanTarget(ch);
    }
  }

  private void channelStart(Entity button, int id, int tick, String k) throws IOException {
    Cast c = castIndex.byAbility.get(id);
    if (c == null || !c.key().equals(k) || input.now - c.time() > 200)
      c = castIndex.closest(k, handle(game.reference(button, "m_hCaster")), id, 200);
    if (c == null) {
      journal.note("unmatchedChannel");
      return;
    }
    Channel old = channelRows.openChannels.get(id);
    if (old != null && old.cast() == c) return;
    channelsIn.channelEnd(id);
    int normal = BattleCatalog.channel(k, c.level());
    String chanMod = BattleRules.channelModifier(k);
    if (chanMod != null) {
      for (Modifier m : tablesIn.pendingMods) {
        if (chanMod.equals(m.name())
            && m.caster() == c.source()
            && m.ability() == c.ability()
            && m.duration() > 0) {
          normal = m.duration();
          if (SS_SHACKLES.equals(k)) {
            shamanChannelTargets.put(id, m);
            Object[] row = journal.casts.get(c.id());
            row[7] = m.parent();
            row[3] = input.slot(m.parent());
            row[16] = (int) row[16] | BattleRules.LOG_TARGET;
            Point recipient = position(input.entity(m.parent()));
            row[17] = x(recipient);
            row[18] = y(recipient);
            row[19] = Math.max(c.time(), input.now);
          }
          break;
        }
      }
    }
    channelRows.openChannels.put(id, new Channel(c.time(), c, normal, null, input.packet()));
  }

  private void close(int handle, Channel ch) throws IOException {
    int end = input.now;
    if (end <= ch.start()) return;
    Point dest = null;
    if (SS_SHACKLES.equals(ch.cast().key())) {
      Modifier anchor = shamanChannelTargets.remove(handle);
      List<Integer> points = shamanChannelTracks.remove(handle);
      journal.add(
          journal.channels,
          ch.start(),
          end,
          ch.cast().id(),
          ch.normal(),
          handle,
          0,
          0,
          0,
          ch.packetStart().tick(),
          anchor == null ? ch.cast().target() : anchor.parent(),
          points == null ? List.of() : points);
    } else
      journal.add(
          journal.channels, ch.start(), end, ch.cast().id(), ch.normal(), handle, x(dest), y(dest));
  }

  private void mode(int handle, int source, int j, int tick, String k, Entity button)
      throws IOException {
    if (k == null || handle(input.findButton(game.hero(j), k)) != handle) return;
    if (p(button, "m_bAutoCastState") instanceof Boolean on)
      journal.add(
          journal.actions, input.now, journal.key(k), j, source, handle, on ? 1 : 0, -1, tick, 0);
  }

  private void spawn(String ability, int handle, Entity e, int tick, String specific, String unit)
      throws IOException {
    Entity owner = game.reference(e, "m_hOwnerEntity");
    if (owner == null) return;
    Cast c =
        SS_WARDS.equals(ability) && rules.enabled(SS_URN)
            ? shamanWard(e, owner)
            : castIndex.closest(ability, owner.getHandle(), 0, 2000);
    if (c == null || BattleRules.samePacketSpawn(ability) && c.tick() != tick) return;
    int life = 0;
    if (SS_WARDS.equals(ability) && rules.enabled(SS_URN))
      for (Modifier m : tablesIn.pendingMods)
        if (m.parent() == handle
            && m.caster() == owner.getHandle()
            && SS_WARD_MOD.equals(m.name())) {
          life = m.duration();
          break;
        }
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
          l.flags() | (target >= 0 && shamanPulse(l, actor) ? SS_SHOCK_PULSE : 0),
          -1);
    }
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
      if (i == 3 || i == 5 && SS_JAR.equals(p.name)) p.axis = world(v.getX(), v.getY());
      if (i == 2 && SS_JAR.equals(p.name)) {
        p.speed = v.getX();
        p.width = v.getY();
      }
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

  private void finishShot(Shot shot, int id, int end, boolean clipped) throws IOException {
    float len = shot.origin.distance(shot.aim);
    float scale = shot.speed / len;
    Object[] row =
        a(
            shot.from,
            Math.max(shot.from, end),
            journal.key(shot.cast.key()),
            shot.cast.slot(),
            -1,
            2,
            shot.cast.id(),
            shot.cast.source(),
            0,
            id,
            shot.origin.x(),
            shot.origin.y(),
            (shot.aim.x() - shot.origin.x()) * scale,
            (shot.aim.y() - shot.origin.y()) * scale,
            0,
            0,
            len,
            0,
            0,
            0);
    if (clipped) {
      row = Arrays.copyOf(row, 21);
      row[20] = BattleRules.CLIPPED;
    }
    journal.add(journal.flights, row);
  }

  private void particleStart(int id, Particle p) throws IOException {
    if (SS_JAR.equals(p.name)) {
      shamanJar(id, p);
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

  private boolean endedUnit(int h) {
    return tablesIn.deleted.contains(h) || integer(n(input.entity(h), "m_iHealth"), 0) <= 0;
  }
}
