package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.wire.shared.demo.proto.DemoUserMessages.CUserMsg_ParticleManager;

/** Match-local evidence and event handlers for ringmaster. */
final class HeroRingmasterEvents {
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
  private final BattleMarkers markers;
  private final BattleFlightIndex travel;
  private final BattleMotionIndex forceIndex;
  private final BattleChannelIndex channelRows;
  private final BattleAttributes traits;
  private final BattleChannelEvents channelsIn;
  private final BattleHitEvents damageIn;
  private final BattleParticleEvents particlesIn;

  static void install(BattleRegistry registry) {
    new HeroRingmasterEvents(registry);
  }

  private HeroRingmasterEvents(BattleRegistry registry) {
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
    markers = registry.require(BattleMarkers.class);
    travel = registry.require(BattleFlightIndex.class);
    forceIndex = registry.require(BattleMotionIndex.class);
    channelRows = registry.require(BattleChannelIndex.class);
    traits = registry.require(BattleAttributes.class);
    channelsIn = registry.require(BattleChannelEvents.class);
    damageIn = registry.require(BattleHitEvents.class);
    particlesIn = registry.require(BattleParticleEvents.class);
    registry.require(BattleRegions.class).register("ringmaster", Region::new);
    registry.require(BattleCycle.class).reset.on("ringmaster", 0, this::reset);
    registry.require(BattleCycle.class).retire.on("ringmaster", this::retire);
    registry
        .require(BattleObjectEvents.class)
        .beforeSampling
        .on("ringmaster", 30, this::beforeSampling);
    registry
        .require(BattleCompletion.class)
        .openAfterInnates
        .on("ringmaster", 10, this::openAfterInnates);
    registry.require(BattleModifierEvents.class).consume.on("ringmaster", 370, this::consume);
    registry.require(BattleModifierEvents.class).move.on("ringmaster", this::move);
    registry.require(BattleChannelEvents.class).channelStart.on("ringmaster", this::channelStart);
    registry.require(BattleChannelEvents.class).close.on("ringmaster", this::close);
    registry.require(BattleChannelEvents.class).mode.on("ringmaster", this::mode);
    registry.require(BattleUnitEvents.class).spawn.on("ringmaster", this::spawn);
    registry.require(BattleControllerEvents.class).ended.on("ringmaster", this::ended);
    registry.require(BattleHitEvents.class).observed.on("ringmaster", this::observed);
    registry.require(BattleLinearEvents.class).open.on("ringmaster", this::open);
    registry.require(BattleLinearEvents.class).stop.on("ringmaster", this::stop);
    registry.require(BattleLinearEvents.class).clip.on("ringmaster", this::clip);
    registry.require(BattleParticleEvents.class).control.on("ringmaster", this::control);
    registry.require(BattleParticleEvents.class).pulse.on("ringmaster", this::pulse);
    registry.require(BattleParticleEvents.class).advance.on("ringmaster", this::advanceParticle);
  }

  private static final String RM = "ringmaster_",
      RM_BOX = RM + "the_box",
      RM_DAGGER = RM + "impalement",
      RM_WHEEL = RM + "wheel",
      RM_SPOT = RM + "spotlight",
      RM_WHIP = RM + "tame_the_beasts",
      RM_RIDE = RM + "summon_unicycle",
      RM_CUSHION = RM + "whoopee_cushion";
  private static final String RM_BOX_BUFF = "modifier_" + RM_BOX + "_buff",
      RM_WHEEL_PULL = "modifier_" + RM_WHEEL + "_mesmerize_pull",
      RM_WHEEL_KNOCK = "modifier_" + RM_WHEEL + "_knockback",
      RM_RIDE_BUFF = "modifier_ringmaster_unicycle_movement",
      RM_WHIP_FEAR = "modifier_" + RM_WHIP + "_fear",
      RM_DAGGER_RESOURCE = "ringmaster_wheel_dagger";
  private static final int RM_BOX_DAGGER = 8192, RM_HIT = 16384;

  private record BoxLive(Modifier modifier, Cast cast) {}

  private record BoxPop(BoxLive box, int end, Point point, int visibility) {}

  private record Spotlight(Area area, Set<Integer> serials) {}

  private final Map<Integer, Spotlight> spotlights = new LinkedHashMap<>();
  private final Set<BoxPop> emittedBoxPops = new HashSet<>();
  private final Map<Integer, BoxLive> boxes = new LinkedHashMap<>();
  private final Deque<BoxPop> boxPops = new ArrayDeque<>();
  private final Map<Integer, Integer> wheelDurations = new HashMap<>();

  private boolean ringmasterState(Modifier m, int recipient) throws IOException {
    String skill =
        switch (m.name()) {
          case RM_BOX_BUFF -> RM_BOX;
          case RM_WHEEL_PULL, RM_WHEEL_KNOCK -> RM_WHEEL;
          case RM_RIDE_BUFF -> RM_RIDE;
          case RM_WHIP_FEAR -> RM_WHIP;
          default -> null;
        };
    if (skill == null
        || !rules.enabled(skill)
        || !skill.equals(input.spell(input.entity(m.ability())))
        || recipient < 0
        || input.slot(m.caster()) < 0) return false;
    Object[] row =
        a(
            input.now,
            recipient,
            journal.key(m.name()),
            input.slot(m.caster()),
            m.aura(),
            m.serial(),
            m.parent(),
            m.caster(),
            journal.key(skill),
            -1,
            m.duration(),
            m.ability(),
            input.mask(input.entity(m.parent())) & input.mask(input.entity(m.caster())));
    journal.add(journal.links, row);
    intervals.heroEffects.put(m.serial(), row);
    if (skill.equals(RM_BOX) && !m.isAura()) {
      Cast c = castIndex.closest(skill, m.caster(), m.ability(), 100);
      if (c != null
          && Math.abs(c.time() - input.now) <= 70
          && (c.flags() & 2) != 0
          && (c.target() == m.parent() || c.target() == 0 && c.source() == m.parent()))
        boxes.put(m.serial(), new BoxLive(m, c));
    }
    return true;
  }

  private void ringmasterPops() {
    boxPops.removeIf(pop -> input.now - pop.end > 100);
    emittedBoxPops.retainAll(boxPops);
    for (Iterator<BoxLive> it = boxes.values().iterator(); it.hasNext(); ) {
      BoxLive box = it.next();
      if (!tablesIn.endedMods.contains(box.modifier.serial())
          && input.now - box.cast.time() <= 8000) continue;
      it.remove();
      if (!tablesIn.endedMods.contains(box.modifier.serial())) continue;
      Entity target = input.entity(box.modifier.parent());
      Point point = null;
      for (Particle p : effects.particles.values())
        if (p.name.equals("ringmaster_hex_magic_end")
            && p.caster == box.modifier.parent()
            && p.origin != null
            && Math.abs(input.now - p.created) <= 70) {
          if (point != null && !point.near(p.origin)) {
            point = null;
            break;
          }
          point = p.origin;
        }
      if (point != null) boxPops.addLast(new BoxPop(box, input.now, point, input.mask(target)));
    }
  }

  private BoxPop boxProjectile(Linear l) {
    if (!RM_DAGGER_RESOURCE.equals(l.resource()) || !rules.enabled(RM_BOX)) return null;
    BoxPop result = null;
    for (BoxPop pop : boxPops) {
      Cast cast = pop.box.cast;
      if (l.source() != cast.source() || l.distance() > 1320 || Math.hypot(l.vx(), l.vy()) < 1)
        continue;
      // Native Box fans start 32 units radially outward from the
      // actual open effect. A manual dagger can share the packet
      // and caster, but has a much longer native distance.
      double dx = l.origin().x() - pop.point.x(), dy = l.origin().y() - pop.point.y();
      double speed = Math.hypot(l.vx(), l.vy());
      if (Math.hypot(dx - 32 * l.vx() / speed, dy - 32 * l.vy() / speed) > 2) continue;
      if (result != null) return null;
      result = pop;
    }
    return result;
  }

  private void ringmasterSpotlight() throws IOException {
    if (!rules.enabled(RM_SPOT)) return;
    for (Iterator<Spotlight> it = spotlights.values().iterator(); it.hasNext(); ) {
      Spotlight spot = it.next();
      spot.serials.removeAll(tablesIn.endedMods);
      if (spot.serials.isEmpty()) {
        spot.area.finish(input.now);
        it.remove();
      }
    }
    for (Modifier m : tablesIn.pendingMods) {
      if (!m.name().equals("modifier_" + RM_SPOT + "_thinker")
          || tablesIn.endedMods.contains(m.serial())
          || !RM_SPOT.equals(input.spell(input.entity(m.ability())))) continue;
      Cast c = castIndex.closest(RM_SPOT, m.caster(), m.ability(), 100);
      if (c == null || c.slot() < 0 || m.duration() <= 0 || m.duration() > 12000) continue;
      Point center = position(input.entity(m.parent()));
      if (center == null) continue;
      int lens = 0;
      for (Particle p : effects.particles.values())
        if (p.owner == m.parent()
            && p.name.equals("ringmaster_spotlight_lightshaft")
            && p.rx == p.ry
            && p.rx == p.rz
            && p.rx >= 275
            && p.rx < 1200) lens = Math.round(p.rx);
      if (lens <= 0) continue;
      Spotlight spot = spotlights.get(c.id());
      if (spot == null) {
        Area area =
            areaRows.begin(
                c,
                m.parent(),
                m.serial(),
                Math.max(c.time(), input.now),
                m.duration(),
                center,
                BattleRules.ENTITY | BattleRules.PARTICLE | BattleRules.SIZE | BattleRules.SPECIAL);
        // The enclosing circle describes potential coverage only.
        area.radius = 450 + lens;
        area.expected = area.radius;
        area.measured = lens;
        area.firstMask = input.mask(input.entity(m.parent()));
        spot = new Spotlight(area, new HashSet<>());
        spotlights.put(c.id(), spot);
      }
      if (spot.area.center.near(center)) spot.serials.add(m.serial());
    }
  }

  private void ringmasterParticles() throws IOException {
    for (Particle p : effects.particles.values()) {
      if (p.used) continue;
      if ((p.name.equals("ringmaster_ult_trap") || p.name.equals("ringmaster_ult_mesmerize"))
          && rules.enabled(RM_WHEEL)) {
        Area z = areaRows.active.get(p.owner);
        if (z == null || !RM_WHEEL.equals(z.cast.key()) || (z.evidence & BattleRules.SUMMON) == 0)
          continue;
        int radius = Math.round(p.rx);
        if (radius < 500 || radius > 2000 || p.rx != p.ry || p.rx != p.rz) continue;
        z.radius = radius;
        z.expected = radius;
        z.measured = p.rx;
        z.evidence |= BattleRules.SIZE | BattleRules.SPECIAL | BattleRules.PARTICLE;
        if (p.name.equals("ringmaster_ult_mesmerize") && z.waves.isEmpty()) {
          Integer duration = wheelDurations.get(p.owner);
          if (duration != null && duration > 0 && z.center != null) {
            z.normal = duration;
            z.waves.add(input.now);
            z.waves.add(z.center.ix());
            z.waves.add(z.center.iy());
            z.waves.add(z.radius);
          }
        }
        p.used = true;
      }
      if (!p.name.equals("ringmaster_wheel_aoe") || !rules.enabled(RM_WHEEL) || p.origin == null)
        continue;
      Area matched = null;
      for (Area z : areaRows.active.values()) {
        if (!RM_WHEEL.equals(z.cast.key())
            || z.cast.source() != p.caster
            || (z.evidence & BattleRules.SUMMON) == 0
            || z.center == null
            || !z.center.near(p.origin)) continue;
        if (matched != null) {
          matched = null;
          break;
        }
        matched = z;
      }
      if (matched != null && matched.radius > 0) {
        ringmasterImpact(matched.cast, matched.parent, p.origin, matched.radius, matched.firstMask);
        p.used = true;
      }
    }
  }

  private void ringmasterImpact(Cast cast, int owner, Point pt, int radius, int vis)
      throws IOException {
    journal.add(
        journal.regions,
        input.now,
        input.now,
        cast.id(),
        owner,
        pt.x(),
        pt.y(),
        radius,
        0,
        vis,
        BattleRules.SPECIAL | BattleRules.PARTICLE | BattleRules.SIZE | BattleRules.INSTANT,
        input.now,
        List.of(),
        List.of(),
        0,
        input.now,
        0,
        0,
        0,
        input.now,
        0,
        radius,
        radius,
        input.now,
        input.now,
        -1);
  }

  private boolean ringmasterDamage(Log l, int actor, int target, int victim) {
    if (target < 0
        || actor < 0
        || l.amount() <= 0
        || !l.type().equals("damage")
        || !rules.enabled(l.name())) return false;
    if (l.name().equals(RM_DAGGER)) {
      int source = handle(game.hero(actor));
      for (Modifier m : tablesIn.pendingMods)
        if (m.name().equals("modifier_" + RM_DAGGER + "_bleed")
            && m.parent() == victim
            && m.caster() == source) return true;
    }
    if (l.name().equals(RM_WHEEL)) {
      int source = handle(game.hero(actor));
      for (Particle p : effects.particles.values())
        if (p.age == 0
            && p.caster == source
            && p.origin != null
            && p.name.equals("ringmaster_wheel_aoe")) {
          Point hit = position(input.entity(victim));
          if (hit != null
              && hit.distance(p.origin) <= Math.max(500, p.rx) + 48
              && l.category() == 0) return true;
        }
    }
    return false;
  }

  private final Map<Integer, Integer> whipTimes = new HashMap<>();

  private final class Region extends Area {
    Region(Cast cast, int parent, int serial, int start, int duration, Point center, int flags) {
      super(
          game.profile,
          "ringmaster",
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
        wheelDurations.remove(parent);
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

  private void reset() {
    boxes.clear();
    boxPops.clear();
    emittedBoxPops.clear();
    wheelDurations.clear();
    spotlights.clear();
  }

  private void retire(int old) {
    whipTimes.remove(old);
  }

  private void beforeSampling(int tick) throws IOException {
    ringmasterPops();
    ringmasterSpotlight();
    ringmasterParticles();
  }

  private void openAfterInnates() throws IOException {
    for (Spotlight spot : spotlights.values()) {
      spot.area.evidence |= BattleRules.CLIPPED;
      spot.area.finish(input.now + 1);
    }
  }

  private boolean consume(Modifier m, int tick, int j) throws IOException {
    return ringmasterState(m, j);
  }

  private void move(Modifier m, int tick, int j, Cast c) throws IOException {
    if (c.source() != m.caster() || m.isAura() || !rules.enabled(c.key())) return;
    boolean cushion =
        RM_CUSHION.equals(c.key())
            && m.parent() == m.caster()
            && m.name().equals("modifier_" + RM_CUSHION + "_active")
            && Math.abs(c.time() - input.now) <= 70;
    Point startPos = actors.previous[j];
    if ((cushion) && startPos != null) {
      Point origin = startPos, requested = null;
      forceIndex.forced.put(
          m.serial(), new Motion(c, j, c.time(), origin, input.mask(game.hero(j)), requested));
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
    channelRows.openChannels.put(id, new Channel(c.time(), c, normal, null, input.packet()));
  }

  private void close(int handle, Channel ch) throws IOException {
    int end = input.now;
    if (end <= ch.start()) return;
    if (ch.cast().key().equals("ringmaster_tame_the_beasts") && rules.enabled(ch.cast().key()))
      whipTimes.put(ch.cast().id(), input.now - ch.packetStart().time());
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

  private boolean ended(int serial, Motion m, int tick) throws IOException {
    boolean ended = tablesIn.endedMods.contains(serial);
    int end = input.now;
    if (!ended && input.now - m.start() < 6000) return false;
    Entity hero = game.hero(m.target());
    Point p = position(hero);
    if (p == null || m.from().distance(p) < 1 || !tablesIn.endedMods.contains(serial)) return true;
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
          l.flags() | (ringmasterDamage(l, actor, target, victim) ? RM_HIT : 0),
          -1);
    }
  }

  private void open(Linear l) throws IOException {
    BoxPop pop = boxProjectile(l);
    Cast cast = pop == null ? lineCast(l) : pop.box.cast;
    String k = pop != null ? RM_DAGGER : cast == null ? rules.linear(l.resource()) : cast.key();
    if (k == null) {
      journal.unknown("linearNoSpell", l.resource(), game.unitName(input.entity(l.source())));
      return;
    }
    if (RM_DAGGER.equals(k) && pop == null && cast == null && l.distance() < 1500) {
      journal.note("ringmasterUnboundShortDagger"); // Don't present a guessed manual cast.
      return;
    }
    int actor = input.slot(l.source());
    if (travel.linear.size() > 4096) {
      journal.note("linearOverflow");
      return;
    }
    if (pop != null) {
      actor = cast.slot();
      if (emittedBoxPops.add(pop))
        ringmasterImpact(
            cast,
            pop.box.modifier.parent(),
            pop.point,
            225 + traits.areaBonus(cast),
            pop.visibility);
    }
    BattleRules.Width width = cast == null ? null : rules.width(k, l.distance());
    int bonus = width == null ? 0 : traits.areaBonus(cast);
    Object[] line =
        a(
            input.now,
            0,
            journal.key(k),
            actor,
            -1,
            2,
            cast == null ? -1 : cast.id(),
            l.source(),
            0,
            l.id(),
            l.origin().x(),
            l.origin().y(),
            l.vx(),
            l.vy(),
            l.ax(),
            l.ay(),
            l.distance(),
            l.maxSpeed(),
            width == null ? 0 : width.near() + bonus,
            width == null ? 0 : width.far() + bonus);
    if (pop != null) {
      line = Arrays.copyOf(line, 21);
      line[20] = RM_BOX_DAGGER;
    }
    travel.linearSources.put(l.id(), "ringmaster");
    if (travel.linear.put(l.id(), line) != null) journal.note("linearReuse");
  }

  private void stop(int h, Object[] row) throws IOException {
    if (row != null && (int) row[0] <= input.now) {
      // A same-tick destroy still proves a launch. A zero length
      // interval must not invent visible travel or a hit.
      row[1] = input.now;
      journal.add(journal.flights, row);
    }
  }

  private void clip(Object[] f) throws IOException {
    Object[] row = Arrays.copyOf(f, 21);
    row[1] = input.now + 1;
    row[20] = BattleRules.CLIPPED;
    journal.add(journal.flights, row);
  }

  private Cast lineCast(Linear l) {
    String k = rules.linear(l.resource());
    if (RM_DAGGER.equals(k)) {
      Cast direct = castIndex.closest(k, l.source(), 0, 100);
      return direct != null && Math.abs(direct.time() - input.now) <= 70 && l.distance() >= 1500
          ? direct
          : null;
    }
    return matchResource(l.resource(), l.source(), 3500);
  }

  private Cast matchResource(String res, int source, int window) {
    String known = rules.linear(res);
    Cast result = null;
    for (Iterator<Cast> it = castIndex.recent.descendingIterator(); it.hasNext(); ) {
      Cast c = it.next();
      if (input.now - c.time() > window || (good(source) && source != c.source())) continue;
      if (!c.key().equals(known) && !BattleRules.matches(res, c.key())) continue;
      if (result != null && (result.source() != c.source() || result.time() == c.time()))
        return null;
      if (result == null) result = c;
    }
    return result;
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
      if (i == 3
          && (p.name.equals("ringmaster_ult_trap") || p.name.equals("ringmaster_ult_mesmerize"))
          && v.getY() >= 2
          && v.getY() <= 4
          && good(p.owner)) wheelDurations.put(p.owner, millis(v.getY()));
      if (i == 1
          && (p.name.equals("ringmaster_ult_trap")
              || p.name.equals("ringmaster_ult_mesmerize")
              || p.name.equals("ringmaster_wheel_aoe")
              || p.name.equals("ringmaster_spotlight_lightshaft"))) {
        p.rx = v.getX();
        p.ry = v.getY();
        p.rz = v.getZ();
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
    if ("ringmaster_tame_the_beasts".equals(skill) && measured > 0) {
      int bonus =
          castIndex
                  .talents
                  .getOrDefault(cast.source(), Set.of())
                  .contains("special_bonus_unique_ringmaster_whip_radius")
              ? 75
              : 0;
      int elapsed = whipTimes.getOrDefault(cast.id(), 0);
      size =
          expected =
              BattleRules.of("ringmaster_tame_the_beasts").channelSize(measured, elapsed, bonus);
    }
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
}
