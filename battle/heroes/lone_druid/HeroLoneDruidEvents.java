package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;
import skadistats.clarity.wire.shared.demo.proto.DemoUserMessages.CUserMsg_ParticleManager;

/** Match-local evidence and event handlers for lone_druid. */
final class HeroLoneDruidEvents {
  private final Set<Integer> bears = new LinkedHashSet<>();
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
  private final BattleMarkers markers;
  private final BattleChannelIndex channelRows;
  private final BattleAttributes traits;
  private final BattleChannelEvents channelsIn;
  private final BattleParticleEvents particlesIn;

  static void install(BattleRegistry registry) {
    new HeroLoneDruidEvents(registry);
  }

  private HeroLoneDruidEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    commands = registry.require(BattleCommands.class);
    castIndex = registry.require(BattleCastIndex.class);
    tablesIn = registry.require(BattleStatusInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    effects = registry.require(BattleParticles.class);
    areaRows = registry.require(BattleRegions.class);
    markers = registry.require(BattleMarkers.class);
    channelRows = registry.require(BattleChannelIndex.class);
    traits = registry.require(BattleAttributes.class);
    channelsIn = registry.require(BattleChannelEvents.class);
    particlesIn = registry.require(BattleParticleEvents.class);
    registry.require(BattleUnitEvents.class).observe("lone_druid", bears::contains);
    registry
        .require(BattleCycle.class)
        .positionsRecorded
        .on(
            "lone_druid",
            100,
            t -> {
              for (int handle : tablesIn.deleted) bears.remove(handle);
            });
    registry
        .require(BattleEntityEvents.class)
        .deleted
        .on(
            "lone_druid",
            e -> {
              if (!game.active()) bears.remove(e.getHandle());
            });
    registry.require(BattleActors.class).missing.on("lone_druid", 0, this::missing);
    registry.require(BattleAttributes.class).measure.on("lone_druid", this::measure);
    registry.require(BattleReleases.class).accepted.on("lone_druid", this::accepted);
    registry.require(BattleRegions.class).register("lone_druid", Region::new);
    registry.require(BattleEntityEvents.class).created.on("lone_druid", this::created);
    registry
        .require(BattleObjectEvents.class)
        .beforeSampling
        .on("lone_druid", 40, this::beforeSampling);
    registry.require(BattleCompletion.class).unitRows.on("lone_druid", 70, this::unitRows);
    registry.require(BattleActors.class).inventoryOwner.on("lone_druid", this::inventoryOwner);
    registry.require(BattleChannelEvents.class).ongoing.on("lone_druid", this::ongoing);
    registry.require(BattleChannelEvents.class).channelStart.on("lone_druid", this::channelStart);
    registry.require(BattleChannelEvents.class).close.on("lone_druid", this::close);
    registry.require(BattleChannelEvents.class).mode.on("lone_druid", this::mode);
    registry.require(BattleUnitEvents.class).identified.on("lone_druid", this::identified);
    registry.require(BattleUnitEvents.class).spawn.on("lone_druid", this::spawn);
    registry.require(BattleParticleEvents.class).control.on("lone_druid", this::control);
    registry.require(BattleParticleEvents.class).pulse.on("lone_druid", this::pulse);
    registry.require(BattleParticleEvents.class).advance.on("lone_druid", this::advanceParticle);
  }

  // Spirit Bear reuses its full handle across summons. A new successful
  // summon (and a living unit) starts the new interval, even without a
  // creation notification. Never attach a clone to another druid.
  private static final String BEAR = "lone_druid_spirit_bear",
      RETURN_BEAR = BEAR + "_return",
      ROAR = "lone_druid_savage_roar",
      BEAR_ROAR = ROAR + "_bear";
  private final List<Object[]> spiritBears = new ArrayList<>();

  private Entity bear(int owner) {
    Entity candidate = null;
    for (int h : bears) {
      Entity e = input.entity(h);
      if (e == null
          || integer(n(e, "m_iHealth"), 0) <= 0
          || (owner >= 0 && input.ownerSlot(e) != owner)) continue;
      if (candidate != null) return null;
      candidate = e;
    }
    return candidate;
  }

  // A living bear already present at the horn has no in-game summon log.
  // Keep its entity interval separate from casts, but sample it exactly
  // like subsequent summons. Neither the owner's path nor an attack gives
  // the location of a bear.
  private void observeBears(int tick) throws IOException {
    if (bears.isEmpty() || !rules.enabled(BEAR)) return;
    for (int h : bears) {
      if (tablesIn.deleted.contains(h)) continue;
      Entity e = input.entity(h);
      Area old = areaRows.active.get(h);
      if (e == null
          || !e.isActive()
          || integer(n(e, "m_lifeState"), 0) != 0
          || integer(n(e, "m_iHealth"), 0) <= 0
          || integer(n(e, "m_iMaxHealth"), 0) <= 0) {
        if (old != null && old.health != null) {
          areaRows.active.remove(h);
          old.finish(input.now);
        }
        continue;
      }
      if (old != null) continue;
      int j = input.ownerSlot(e);
      if (j < 0 || !"lone_druid".equals(game.heroName(j)) || e != bear(j)) continue;
      Point p = position(e);
      if (p == null) continue;
      Cast observed =
          new Cast(
              -1,
              input.now,
              tick,
              BEAR,
              j,
              handle(game.hero(j)),
              0,
              0,
              0,
              0,
              0,
              null,
              0,
              null,
              null);
      areaRows.active.put(
          h,
          areaRows.begin(observed, h, 0, input.now, 0, p, BattleRules.ENTITY | BattleRules.SUMMON));
    }
  }

  // CP1 is attached to the actual emitter and CP2 gives its fear radius
  // (including the talent). A second roar needs its own particle, even
  // if the player owns Shard. The ally speed aura has a different radius.
  private void roars(Cast c, Entity caster) throws IOException {
    int owner = c.slot() >= 0 ? c.slot() : input.ownerSlot(caster);
    if (owner < 0 || !"lone_druid".equals(game.heroName(owner))) return;
    int body = handle(game.hero(owner)), spirit = handle(bear(owner));
    if (c.source() != body && c.source() != spirit) return;
    Set<Integer> emitted = new HashSet<>();
    for (Particle p : effects.particles.values()) {
      if (!ROAR.equals(p.name)
          || p.used
          || p.age != 0
          || p.victim != p.owner
          || p.owner != body && p.owner != spirit
          || !good(p.owner)
          || p.end == null
          || p.width <= 0
          || p.width > 4000
          || !emitted.add(p.owner)) continue;
      int at = Math.max(input.now, c.time()), size = Math.round(p.width);
      int proof =
          BattleRules.ENTITY
              | BattleRules.PARTICLE
              | BattleRules.SIZE
              | BattleRules.SPECIAL
              | BattleRules.INSTANT;
      journal.add(
          journal.regions,
          at,
          at,
          c.id(),
          p.owner,
          p.end.x(),
          p.end.y(),
          size,
          0,
          input.mask(input.entity(p.owner)),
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
          0,
          p.width,
          size,
          input.now,
          input.now,
          -1);
      p.used = true;
    }
  }

  private Entity missing(Log l) {
    if (BattleRules.sameUnit(l.actor(), "npc_dota_lone_druid_bear")) return bear(-1);
    return null;
  }

  private int measure(Cast c) {
    if (c.radius() == 0 || !rules.enabled(c.key())) return c.radius();
    int bonus = traits.areaBonus(c);
    if (c.key().equals("lone_druid_entangle") && (c.flags() & 2) != 0) bonus += 100;
    return c.radius() + bonus;
  }

  private void accepted(Cast c, Log l, Entity unit, int target, Point at) throws IOException {
    int actor = c.slot();
    int time = c.time();
    if ((ROAR.equals(c.key()) || BEAR_ROAR.equals(c.key())) && rules.enabled(c.key()))
      roars(c, unit);
    if (actor >= 0 && BEAR.equals(l.name()) && rules.enabled(l.name())) {
      Entity bear = bear(actor);
      if (bear != null) {
        int h = handle(bear);
        Area old = areaRows.active.get(h);
        if (old != null) old.finish(input.now);
        areaRows.active.put(
            h,
            areaRows.begin(
                c,
                h,
                0,
                Math.max(time, input.now),
                0,
                position(bear),
                BattleRules.ENTITY | BattleRules.SUMMON));
      }
    }
  }

  private final class Region extends Area {
    Region(Cast cast, int parent, int serial, int start, int duration, Point center, int flags) {
      super(
          game.profile,
          "lone_druid",
          input.now,
          cast,
          parent,
          serial,
          start,
          duration,
          center,
          flags);
      health =
          cast.slot() >= 0
                  && (flags & BattleRules.SUMMON) != 0
                  && (BEAR.equals(cast.key()) && "lone_druid".equals(game.heroName(cast.slot())))
              ? new ArrayList<>()
              : null;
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
      if (health != null) {
        int max = integer(n(parentEntity, "m_iMaxHealth"), 0),
            hp = integer(n(parentEntity, "m_iHealth"), 0);
        if (hp <= 0 || max <= 0) return;
        int at = Math.max(input.now, from),
            percent = Math.min(100, Math.max(1, Math.round(100f * hp / max)));
        if (!game.active()) trimAfter(health, 2, at);
        int n = health.size();
        if (n > 0 && health.get(n - 2) == at) health.set(n - 1, percent);
        else if (n == 0 || health.get(n - 1) != percent) {
          journal.point();
          health.add(at);
          health.add(percent);
        }
      }
      append(journal, game, input.now, p, vis);
    }

    @Override
    void onEnd(int end, int castId) throws IOException {
      int packetEnd = end;
      if (center == null || end <= from || observed >= end) {
        journal.note("noAreaPosition");
        return;
      }
      if (health != null) {
        trimAfter(health, 2, end - 1);
        trimAfter(changes, 4, end - 1);
        if (cast.id() < 0) changes.addAll(0, List.of(from, center.ix(), center.iy(), firstMask));
        if (!health.isEmpty() && health.get(0) == from) {
          journal.add(
              spiritBears,
              from,
              end,
              cast.slot(),
              parent,
              cast.id() < 0 ? changes : List.of(),
              health);
        }
        if (cast.id() < 0) return;
      }
      write(journal, end, castId, rules.shape(cast.key()), packetEnd, cast.clickError(center));
    }

    @Override
    void particleEnd() throws IOException {
      int end = input.now;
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

  private void created(String type, Entity e) {
    // A bear summoned before the horn can keep the same handle for
    // the match. Track its identity now, without inventing a cast.
    if (type.equals("CDOTA_Unit_SpiritBear")) bears.add(e.getHandle());
  }

  private void beforeSampling(int tick) throws IOException {
    observeBears(tick);
  }

  private void unitRows(Map<String, Object> out) throws IOException {
    if (!spiritBears.isEmpty()) out.put("spiritBears", spiritBears);
  }

  private boolean inventoryOwner(int owner, Entity parent, String unit, Modifier m, Cast c) {
    // m_hOwnerEntity can point to the player controller. ownerSlot
    // resolves that case using the unique team/player pair.
    return owner >= 0
        && "lone_druid".equals(game.heroName(owner))
        && "npc_dota_lone_druid_bear".equals(unit)
        && bears.contains(m.parent())
        && input.ownerSlot(parent) == owner
        && handle(input.findButton(parent, c.key())) == m.ability();
  }

  private void ongoing(int id, Channel ch) throws IOException {
    if (RETURN_BEAR.equals(ch.cast().key()) && endedUnit(ch.cast().source()))
      channelsIn.channelEnd(id);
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
    if (RETURN_BEAR.equals(k) && rules.enabled(k)) normal = 3000;
    channelRows.openChannels.put(id, new Channel(c.time(), c, normal, null, input.packet()));
  }

  private void close(int handle, Channel ch) throws IOException {
    int end = input.now;
    if (end <= ch.start()) return;
    Point dest = null;
    journal.add(
        journal.channels, ch.start(), end, ch.cast().id(), ch.normal(), handle, x(dest), y(dest));
    if (RETURN_BEAR.equals(ch.cast().key()) && rules.enabled(RETURN_BEAR)) {
      Area z = areaRows.active.get(ch.cast().source());
      Entity e = input.entity(ch.cast().source());
      Point p = position(e);
      // A full channel can still end in a cancellation. Require
      // both native Return particles on the very same bear. Even
      // very short successful jumps have an observed start and end.
      Point start = null;
      boolean landed = false;
      for (Particle part : effects.particles.values())
        if (part.age == 0 && part.caster == ch.cast().source()) {
          if ("lone_druid_bear_blink_start".equals(part.name)) start = part.origin;
          if ("lone_druid_bear_blink_end".equals(part.name)) landed = true;
        }
      if (z != null
          && z.health != null
          && z.from <= ch.start()
          && z.lastMask >= 0
          && start != null
          && landed
          && p != null
          && integer(n(e, "m_iHealth"), 0) > 0)
        journal.add(
            journal.moves,
            input.now,
            input.now,
            ch.cast().id(),
            -1,
            start.ix(),
            start.iy(),
            p.ix(),
            p.iy(),
            z.lastMask & input.mask(e));
    }
  }

  private void mode(int handle, int source, int j, int tick, String k, Entity button)
      throws IOException {
    if (k == null || handle(input.findButton(game.hero(j), k)) != handle) return;
    if (p(button, "m_bAutoCastState") instanceof Boolean on)
      journal.add(
          journal.actions, input.now, journal.key(k), j, source, handle, on ? 1 : 0, -1, tick, 0);
  }

  private void identified(String unit, Entity e, int handle, int tick) {
    if ("npc_dota_lone_druid_bear".equals(unit)) bears.add(handle);
  }

  private void spawn(String ability, int handle, Entity e, int tick, String specific, String unit)
      throws IOException {
    Entity owner = game.reference(e, "m_hOwnerEntity");
    if (owner == null && "npc_dota_lone_druid_bear".equals(unit)) {
      int j = input.ownerSlot(e);
      if (j >= 0) owner = game.hero(j);
    }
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
        if (ROAR.equals(p.name) && cp.hasFallbackPosition()) {
          var v = cp.getFallbackPosition();
          p.end = world(v.getX(), v.getY());
        }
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

  private void pulse(Particle p, String skill) throws IOException {
    if (p.origin == null || good(p.binding)) return;
    if (p.rx <= 0) return;
    Cast cast = null;
    for (Iterator<Cast> it = castIndex.recent.descendingIterator(); it.hasNext(); ) {
      Cast c = it.next();
      if (input.now - c.time() > 3000
          || !c.key().equals(skill)
          || good(p.caster) && p.caster != c.source()
          || good(p.owner) && p.owner != c.source()) continue;
      if (!confirmedPoint(c, p.origin)) continue;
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
