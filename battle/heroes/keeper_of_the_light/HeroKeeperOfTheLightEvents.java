package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.wire.shared.demo.proto.DemoUserMessages.CUserMsg_ParticleManager;

/** Match-local evidence and event handlers for keeper_of_the_light. */
final class HeroKeeperOfTheLightEvents {
  private static final int ORDER_TICKS = 90;
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattlePositions actors;
  private final BattleCommands commands;
  private final BattleCastIndex castIndex;
  private final BattleStatusInput tablesIn;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleParticles effects;
  private final BattleRegions areaRows;
  private final BattleIntervals intervals;
  private final BattleMotionIndex forceIndex;
  private final BattleChannelIndex channelRows;
  private final BattleAttributes traits;
  private final BattleChannelEvents channelsIn;

  static void install(BattleRegistry registry) {
    new HeroKeeperOfTheLightEvents(registry);
  }

  private HeroKeeperOfTheLightEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    actors = registry.require(BattlePositions.class);
    commands = registry.require(BattleCommands.class);
    castIndex = registry.require(BattleCastIndex.class);
    tablesIn = registry.require(BattleStatusInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    effects = registry.require(BattleParticles.class);
    areaRows = registry.require(BattleRegions.class);
    intervals = registry.require(BattleIntervals.class);
    forceIndex = registry.require(BattleMotionIndex.class);
    channelRows = registry.require(BattleChannelIndex.class);
    traits = registry.require(BattleAttributes.class);
    channelsIn = registry.require(BattleChannelEvents.class);
    registry.require(BattleRegions.class).register("keeper_of_the_light", Region::new);
    registry
        .require(BattleObjectEvents.class)
        .beforeStates
        .on("keeper_of_the_light", 60, this::beforeStates);
    registry
        .require(BattleModifierEvents.class)
        .consume
        .on("keeper_of_the_light", 250, this::consume);
    registry.require(BattleModifierEvents.class).move.on("keeper_of_the_light", this::move);
    registry
        .require(BattleChannelEvents.class)
        .channelStart
        .on("keeper_of_the_light", this::channelStart);
    registry.require(BattleChannelEvents.class).close.on("keeper_of_the_light", this::close);
    registry.require(BattleChannelEvents.class).mode.on("keeper_of_the_light", this::mode);
    registry.require(BattleControllerEvents.class).ended.on("keeper_of_the_light", this::ended);
    registry.require(BattleParticleEvents.class).control.on("keeper_of_the_light", this::control);
    registry
        .require(BattleParticleEvents.class)
        .advance
        .on("keeper_of_the_light", this::advanceParticle);
  }

  private static final String LIGHT = "keeper_of_the_light_",
      ILLUMINATE = LIGHT + "illuminate",
      INNER = "huskar_inner_fire",
      BLIND = LIGHT + "blinding_light",
      FORM = LIGHT + "spirit_form",
      WISP = LIGHT + "will_o_wisp";

  private record Charge(Cast cast, Modifier mod, Point origin, Point aim, int from) {}

  private final Map<Integer, Charge> charges = new LinkedHashMap<>();
  private final Map<Integer, Object[]> lightWaves = new LinkedHashMap<>();

  private void startCharge(Modifier m, int tick) {
    Cast c = castIndex.byAbility.get(m.ability());
    Point origin = position(input.entity(m.parent()));
    if (origin == null
        || c == null
        || c.tick() != tick
        || !ILLUMINATE.equals(c.key())
        || c.slot() < 0
        || c.source() != m.caster()
        || m.duration() <= 0) return;
    Point aim = c.click();
    if (m.parent() != c.source()) {
      // The independent charge has its own ground anchor and forward vector.
      for (Particle p : effects.particles.values())
        if (p.age == 0
            && p.caster == c.source()
            && (ILLUMINATE + "_charge_spirit_form").equals(p.name)
            && origin.near(p.end)
            && Math.abs(Math.hypot(p.ux, p.uy) - 1) < .01)
          aim = position(origin.x() + p.ux * 1000, origin.y() + p.uy * 1000);
    }
    charges.put(m.serial(), new Charge(c, m, origin, aim, Math.max(c.time(), input.now)));
  }

  private boolean waveOf(Particle p, Cast c, Point origin) {
    double speed = Math.hypot(p.ux, p.uy);
    return p.age == 0
        && !p.used
        && ILLUMINATE.equals(p.name)
        && p.caster == c.source()
        && origin != null
        && origin.near(p.origin)
        && p.width > 0
        && p.width <= 2000
        && p.waveDuration > 0
        && p.waveDuration <= 8
        && speed > 0
        && speed < 5000;
  }

  private void emitWave(Cast c, int id, Particle p, int start) throws IOException {
    p.used = true;
    Object[] row =
        a(
            start,
            start + millis(p.waveDuration),
            journal.key(ILLUMINATE),
            c.slot(),
            -1,
            2,
            c.id(),
            c.source(),
            0,
            id,
            p.origin.x(),
            p.origin.y(),
            p.ux,
            p.uy,
            0,
            0,
            Math.round(Math.hypot(p.ux, p.uy) * p.waveDuration),
            0,
            p.width,
            p.width);
    journal.add(journal.flights, row);
    lightWaves.put(id, row);
  }

  // A stop order does not create a projectile. Only accept the wave emitted
  // by this caster at this charge's anchor, even when the channel was cut.
  private void updateLight(int tick) throws IOException {
    for (var it = charges.values().iterator(); it.hasNext(); ) {
      Charge q = it.next();
      Cast c = q.cast;
      boolean ended =
          tablesIn.endedMods.contains(q.mod.serial()) || tablesIn.deleted.contains(q.mod.parent());
      int release = 0, close = input.now;
      for (var pair : effects.particles.entrySet()) {
        Particle p = pair.getValue();
        if (!waveOf(p, c, q.origin)) continue;
        boolean manual =
            commands.orders.stream()
                .anyMatch(
                    o ->
                        o.source() == c.source()
                            && o.tick() >= tick - 1
                            && o.tick() >= c.tick()
                            && (ILLUMINATE + "_end").equals(o.key()));
        release = input.now - q.from >= q.mod.duration() - 35 ? 1 : manual ? 2 : 3;
        Cast stop = manual ? castIndex.closest(ILLUMINATE + "_end", c.source(), 0, 70) : null;
        int start =
            stop != null && stop.tick() == tick ? Math.max(input.now, stop.time()) : input.now;
        emitWave(c, pair.getKey(), p, start);
        close = start;
        break;
      }
      if (!ended && release == 0 && input.now - q.from <= q.mod.duration() + 100) continue;
      it.remove();
      if (close > q.from)
        journal.add(
            journal.channels,
            q.from,
            close,
            c.id(),
            q.mod.duration(),
            c.ability(),
            x(q.origin),
            y(q.origin),
            -4,
            q.mod.parent(),
            x(q.aim),
            y(q.aim),
            release);
    }
    // Spirit Form can expire in the cast packet. Match both anchors
    // before the particle loop advances the age of either particle.
    for (var pair : effects.particles.entrySet()) {
      Particle p = pair.getValue();
      if (p.age != 0 || p.used || !ILLUMINATE.equals(p.name) || !good(p.caster)) continue;
      Cast c = castIndex.closest(ILLUMINATE, p.caster, 0, 70);
      if (c == null || c.slot() < 0 || c.tick() != tick || !waveOf(p, c, c.origin())) continue;
      for (Particle q : effects.particles.values())
        if (q.age == 0
            && q.caster == c.source()
            && (ILLUMINATE + "_charge_spirit_form").equals(q.name)
            && p.origin.near(q.end)) {
          emitWave(c, pair.getKey(), p, Math.max(input.now, c.time()));
          break;
        }
    }
    for (var it = lightWaves.entrySet().iterator(); it.hasNext(); ) {
      var pair = it.next();
      Object[] wave = pair.getValue();
      if (effects.endedParticles.contains(pair.getKey())) wave[1] = input.now;
      if ((int) wave[1] <= input.now) it.remove();
    }
  }

  private final class Region extends Area {
    private int glowParticle = -1;

    Region(Cast cast, int parent, int serial, int start, int duration, Point center, int flags) {
      super(
          game.profile,
          "keeper_of_the_light",
          input.now,
          cast,
          parent,
          serial,
          start,
          duration,
          center,
          flags);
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
      if (WISP.equals(cast.key()) && (evidence & BattleRules.SUMMON) != 0 && rules.enabled(WISP)) {
        if (effects.endedParticles.contains(glowParticle)) glowParticle = -1;
        for (var entry : effects.particles.entrySet()) {
          Particle effect = entry.getValue();
          if (effect.age != 0 || effect.owner != parent) continue;
          if ("keeper_dazzling_on".equals(effect.name)
              && !effects.endedParticles.contains(entry.getKey())) glowParticle = entry.getKey();
          if ("keeper_dazzling".equals(effect.name) && effect.rx >= 500 && effect.rx < 2000)
            radius = Math.round(effect.rx);
        }
        if (radius == 0) radius = traits.radius(cast);
        int hp = integer(n(parentEntity, "m_iHealth"), 0),
            max = integer(n(parentEntity, "m_iMaxHealth"), 0);
        int on = glowParticle >= 0 ? 1 : 0, i = waves.size();
        if (hp > 0
            && max >= hp
            && max <= 32768
            && (i == 0
                || waves.get(i - 3) != hp
                || waves.get(i - 2) != max
                || waves.get(i - 1) != on)) {
          journal.point();
          waves.add(Math.max(from, input.now));
          waves.add(hp);
          waves.add(max);
          waves.add(on);
        }
      }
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

  private void beforeStates(int tick) throws IOException {
    if (!charges.isEmpty()
        || !lightWaves.isEmpty()
        || rules.enabled(ILLUMINATE)
            && !castIndex.recent.isEmpty()
            && castIndex.recent.peekLast().tick() == tick) updateLight(tick);
  }

  private boolean consume(Modifier m, int tick, int j) throws IOException {
    if (("modifier_" + ILLUMINATE).equals(m.name()) && rules.enabled(ILLUMINATE)) {
      startCharge(m, tick);
      return true;
    }
    if (("modifier_" + FORM).equals(m.name())
        && m.parent() == m.caster()
        && input.slot(m.parent()) >= 0
        && FORM.equals(input.spell(input.entity(m.ability())))
        && rules.enabled(FORM)) {
      heroLink(m, input.slot(m.parent()), FORM);
      return true;
    }
    return false;
  }

  private void move(Modifier m, int tick, int j, Cast c) throws IOException {
    if (c.source() != m.caster() || m.isAura() || !rules.enabled(c.key())) return;
    boolean knock =
        BLIND.equals(c.key())
            && "modifier_blinding_light_knockback".equals(m.name())
            && c.source() != m.parent()
            && c.tick() == tick;
    Point startPos = actors.previous[j] == null ? null : position(game.hero(j));
    if ((knock) && startPos != null) {
      Point origin = startPos, requested = null;
      forceIndex.forced.put(
          m.serial(), new Motion(c, j, c.time(), origin, input.mask(game.hero(j)), requested));
    }
  }

  private void channelStart(Entity button, int id, int tick, String k) throws IOException {
    if (ILLUMINATE.equals(k) && rules.enabled(k)) return;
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
    channelRows.openChannels.put(id, new Channel(c.time(), c, normal, null, input.packet()));
  }

  private void close(int handle, Channel ch) throws IOException {
    int end = input.now;
    if (end <= ch.start()) return;
    Point dest = null;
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

  private boolean ended(int serial, Motion m, int tick) throws IOException {
    boolean ended = tablesIn.endedMods.contains(serial);
    int end = input.now;
    if (!ended && input.now - m.start() < 6000) return false;
    Entity hero = game.hero(m.target());
    Point p = position(hero);
    if (p == null || m.from().distance(p) < 1 || !tablesIn.endedMods.contains(serial)) return true;
    if (BLIND.equals(m.cast().key())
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

  private void control(Particle p, CUserMsg_ParticleManager m) {
    if (m.hasUpdateParticleTransform()) {
      var cp = m.getUpdateParticleTransform();
      int i = cp.getControlPoint();
      if (!cp.hasPosition()) return;
      var v = cp.getPosition();
      if (ILLUMINATE.equals(p.name)) {
        if (i == 1) {
          p.ux = v.getX();
          p.uy = v.getY();
        }
        if (i == 2) p.width = v.getX();
        if (i == 10) p.waveDuration = v.getX();
      } else if (i == 2 && (ILLUMINATE + "_charge_spirit_form").equals(p.name)) {
        p.ux = v.getX();
        p.uy = v.getY();
      }
      if (i == 0) {
        p.origin = world(v.getX(), v.getY());
        p.startZ = v.getZ();
      }
      if (i == 1) {
        p.end = world(v.getX(), v.getY());
        p.endZ = v.getZ();
      }
      if (i == 1 && "keeper_dazzling".equals(p.name)) p.rx = v.getX();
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
    if ((BLIND + "_aoe").equals(p.name) && good(p.caster)) {
      String skill = BLIND;
      if (!rules.enabled(skill)) return;
      Point center = p.end;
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

  private void heroLink(Modifier m, int target, String ability) throws IOException {
    Object[] row =
        a(
            input.now,
            target,
            journal.key(m.name()),
            input.slot(m.caster()),
            m.aura(),
            m.serial(),
            m.parent(),
            m.caster(),
            journal.key(ability),
            -1,
            m.duration(),
            m.ability(),
            input.mask(input.entity(m.parent())));
    journal.add(journal.links, row);
    intervals.heroEffects.put(m.serial(), row);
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
