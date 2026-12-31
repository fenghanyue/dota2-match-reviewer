package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleFlightIndex.Tracking;
import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import io.github.fenghanyue.dotareplay.BattleParticles.Shot;
import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.wire.shared.demo.proto.DemoUserMessages.CUserMsg_ParticleManager;

/** Match-local evidence and event handlers for snapfire. */
final class HeroSnapfireEvents {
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
  private final BattleIntervals intervals;
  private final BattleFlightIndex travel;
  private final BattleMotionIndex forceIndex;
  private final BattleAttributes traits;
  private final BattleHitEvents damageIn;
  private final BattleLaunchEvents flying;

  static void install(BattleRegistry registry) {
    new HeroSnapfireEvents(registry);
  }

  private HeroSnapfireEvents(BattleRegistry registry) {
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
    intervals = registry.require(BattleIntervals.class);
    travel = registry.require(BattleFlightIndex.class);
    forceIndex = registry.require(BattleMotionIndex.class);
    traits = registry.require(BattleAttributes.class);
    damageIn = registry.require(BattleHitEvents.class);
    flying = registry.require(BattleLaunchEvents.class);
    registry.require(BattleRegions.class).register("snapfire", Region::new);
    registry.require(BattleCycle.class).reset.on("snapfire", 0, this::reset);
    registry.require(BattleObjectEvents.class).beforeStates.on("snapfire", 110, this::beforeStates);
    registry
        .require(BattleObjectEvents.class)
        .regionsClosed
        .on("snapfire", 10, this::regionsClosed);
    registry.require(BattleLogEvents.class).healing.on("snapfire", this::healing);
    registry.require(BattleModifierEvents.class).consume.on("snapfire", 340, this::consume);
    registry.require(BattleModifierEvents.class).move.on("snapfire", this::move);
    registry.require(BattleChannelEvents.class).candidate.on("snapfire", this::candidate);
    registry.require(BattleChannelEvents.class).interval.on("snapfire", this::interval);
    registry.require(BattleControllerEvents.class).ended.on("snapfire", this::ended);
    registry.require(BattleHitEvents.class).observed.on("snapfire", this::observed);
    registry.require(BattleLaunchEvents.class).launch.on("snapfire", this::launch);
    registry.require(BattleParticleEvents.class).control.on("snapfire", this::control);
    registry.require(BattleParticleEvents.class).arrivals.on("snapfire", 0, this::arrivals);
    registry.require(BattleParticleEvents.class).destroy.on("snapfire", this::destroy);
    registry.require(BattleParticleEvents.class).clipped.on("snapfire", this::clipped);
    registry.require(BattleParticleEvents.class).advance.on("snapfire", this::advanceParticle);
  }

  private record SnapPassenger(int serial, int handle, Cast cast, Object[] row) {}

  private final Map<Integer, SnapPassenger> snapPassengers = new HashMap<>(),
      snapArcs = new HashMap<>();

  private boolean snapModifier(Modifier m, int j, int tick) throws IOException {
    if (m.isAura()) return false;
    if ("modifier_snapfire_firesnap_cookie_pre_hop".equals(m.name())
        || "modifier_snapfire_firesnap_cookie_short_hop".equals(m.name())) {
      // Stop at the actual receive packet even when target motion
      // would make geometric tracking chase the jumping ally.
      if (!rules.enabled("snapfire_firesnap_cookie")) return false;
      for (var it = travel.tracking.values().iterator(); it.hasNext(); ) {
        Tracking tr = it.next();
        if (tr.launch.source() == m.caster()
            && tr.launch.ability() == m.ability()
            && tr.launch.target() == m.parent()
            && "hero_snapfire_cookie_projectile".equals(tr.launch.resource())
            && position(input.entity(m.parent())) != null) {
          tr.nativeArrival(
              position(input.entity(m.parent())), input.mask(input.entity(m.parent())));
          it.remove();
        }
      }
      return false;
    }
    boolean belly = "modifier_snapfire_gobble_up_belly_has_unit".equals(m.name());
    boolean arc = "modifier_snapfire_spit_creep_arcing_unit".equals(m.name());
    if (!belly && !arc && !(j < 0 && "modifier_stunned".equals(m.name()))) return false;
    Cast c = castIndex.byAbility.get(m.ability());
    if (c == null || c.slot() < 0 || c.source() != m.caster() || !rules.enabled(c.key()))
      return false;
    if (belly
        && c.tick() == tick
        && SNAP_GOBBLE.equals(c.key())
        && c.source() == m.parent()
        && good(c.target())) {
      for (Modifier guest : tablesIn.pendingMods)
        if (guest.parent() == c.target()
            && guest.caster() == c.source()
            && guest.ability() == m.ability()
            && guest.name().equals("modifier_snapfire_gobble_up_creep")) {
          Object[] row =
              a(
                  c.time(),
                  j,
                  journal.key(m.name()),
                  c.slot(),
                  m.aura(),
                  m.serial(),
                  m.parent(),
                  m.caster(),
                  journal.key(c.key()),
                  -1,
                  m.duration() > 0 ? m.duration() : 3000,
                  m.ability(),
                  input.mask(input.entity(m.parent())),
                  c.id());
          journal.add(journal.links, row);
          snapPassengers.put(c.source(), new SnapPassenger(m.serial(), guest.parent(), c, row));
          return true;
        }
    }
    if (arc && c.tick() == tick && SNAP_SPIT.equals(c.key())) {
      SnapPassenger passenger = snapPassengers.get(c.source());
      if (passenger != null && passenger.handle == m.parent()) {
        passenger.row[9] = c.time();
        snapPassengers.remove(c.source());
      }
      snapArcs.put(m.serial(), new SnapPassenger(m.serial(), m.parent(), c, null));
      Point start = position(input.entity(m.parent()));
      if (j >= 0 && start != null)
        forceIndex.forced.put(
            m.serial(),
            new Motion(c, j, c.time(), start, input.mask(input.entity(m.parent())), null));
      return true;
    }
    if (j < 0
        && "modifier_stunned".equals(m.name())
        && (SNAP_SPIT.equals(c.key()) || "snapfire_firesnap_cookie".equals(c.key()))
        && m.duration() > 0
        && input.now - c.time() < 6000) {
      Object[] row =
          a(
              input.now,
              j,
              journal.key(m.name()),
              c.slot(),
              m.aura(),
              m.serial(),
              m.parent(),
              m.caster(),
              journal.key(c.key()),
              -1,
              m.duration(),
              m.ability(),
              input.mask(input.entity(m.parent())),
              c.id());
      journal.add(journal.links, row);
      intervals.heroEffects.put(m.serial(), row);
      return true;
    }
    return false;
  }

  private void updateSnap() {
    for (var it = snapPassengers.values().iterator(); it.hasNext(); ) {
      SnapPassenger p = it.next();
      if (tablesIn.endedMods.contains(p.serial)
          || tablesIn.deleted.contains(p.handle)
          || integer(n(input.entity(p.cast.source()), "m_iHealth"), 0) <= 0
          || input.now >= p.cast.time() + (int) p.row[10] + 100) {
        p.row[9] = Math.min(input.now, p.cast.time() + (int) p.row[10]);
        it.remove();
      }
    }
  }

  private static final String SNAP_KISSES = "snapfire_mortimer_kisses",
      SNAP_GOBBLE = "snapfire_gobble_up",
      SNAP_SPIT = "snapfire_spit_creep",
      SNAP_BLOB = "snapfire_lizard_blobs_arced",
      SNAP_LINGER = "hero_snapfire_ultimate_linger",
      SNAP_LAND = "hero_snapfire_cookie_landing";

  private static boolean snapSkill(String k) {
    return SNAP_KISSES.equals(k) || "snapfire_firesnap_cookie".equals(k) || SNAP_SPIT.equals(k);
  }

  private void snapImpact(Cast c, Point point, int radius) throws IOException {
    int flags = BattleRules.PARTICLE | BattleRules.SPECIAL | BattleRules.INSTANT;
    journal.add(
        journal.regions,
        input.now,
        input.now,
        c.id(),
        0,
        point.x(),
        point.y(),
        radius,
        0,
        0,
        flags,
        input.now,
        List.of(),
        List.of(),
        0,
        input.now,
        0);
  }

  private void snapParticle(int id, Particle p) throws IOException {
    if (p.origin == null || !good(p.caster)) return;
    if (SNAP_LAND.equals(p.name)) {
      Cast c = castIndex.closest("snapfire_firesnap_cookie", p.caster, 0, 2500);
      if (c != null
          && rules.enabled(c.key())
          && p.rx > 0
          && p.rx <= 1000
          && p.rx == p.ry
          && p.rx == p.rz) {
        snapImpact(c, p.origin, Math.round(p.rx));
        p.used = true;
      }
      return;
    }
    if (SNAP_BLOB.equals(p.name)) {
      if (p.shot != null || p.end == null || p.origin.distance(p.end) < 1 || !(p.speed > 0)) return;
      // The same resource is used by two spells. Kisses is attached
      // to Mortimer; a Shard blob starts at the recipient's hop.
      Cast c = null;
      if (p.binding == p.caster) c = castIndex.closest(SNAP_KISSES, p.caster, 0, 8000);
      else if (!good(p.binding))
        for (Modifier m : tablesIn.pendingMods) {
          if (!"modifier_snapfire_firesnap_cookie_short_hop".equals(m.name())
              || m.caster() != p.caster) continue;
          Cast hop = castIndex.byAbility.get(m.ability());
          if (hop != null
              && hop.source() == m.caster()
              && hop.target() == m.parent()
              && "snapfire_firesnap_cookie".equals(hop.key())
              && input.now - hop.time() < 2000
              && (hop.flags() & 4) != 0) c = hop;
        }
      if (c != null && rules.enabled(c.key())) {
        int radius =
            SNAP_KISSES.equals(c.key())
                ? traits.radius(c)
                : BattleCatalog.radius(SNAP_KISSES, 1) + traits.areaBonus(c);
        p.shot = new Shot(c, Math.max(c.time(), input.now), p.origin, p.end, p.speed, radius);
      }
      return;
    }
    // A separate particle owns each pool. Its duration control point
    // is nominal only; the actual destruction packet closes the area.
    if (!(p.speed > 0 && p.speed <= 20)) return;
    Cast c = null;
    int radius = 0;
    for (Shot shot : arrivals)
      if (snapSkill(shot.cast.key()) && shot.cast.source() == p.caster && shot.aim.near(p.origin)) {
        if (c != null && c != shot.cast) return;
        c = shot.cast;
        radius = shot.radius;
      }
    for (SnapPassenger arc : snapArcs.values()) {
      if (arc.cast.source() != p.caster || !tablesIn.endedMods.contains(arc.serial)) continue;
      // Collision resolution can move the passenger by a few units in
      // the release packet. Use the actual pool, never the order point.
      Point landed = position(input.entity(arc.handle));
      if (landed == null || landed.distance(p.origin) > 16) continue;
      if (c != null) return;
      c = arc.cast;
      radius = BattleCatalog.radius(SNAP_KISSES, 1) + traits.areaBonus(c);
    }
    if (c == null) return;
    if (SNAP_SPIT.equals(c.key())) snapImpact(c, p.origin, traits.radius(c));
    Area z =
        areaRows.begin(
            c,
            0,
            0,
            input.now,
            millis(p.speed),
            p.origin,
            BattleRules.PARTICLE | BattleRules.SPECIAL);
    z.radius = radius;
    areaRows.particleAreas.put(id, z);
    p.used = true;
  }

  private final class Region extends Area {
    Region(Cast cast, int parent, int serial, int start, int duration, Point center, int flags) {
      super(
          game.profile,
          "snapfire",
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
        finish(input.now);
        return true;
      }
      return false;
    }

    @Override
    void truncateParticle() throws IOException {
      if ((axisEnd != null || snapSkill(cast.key())) && normal > input.now - from) {
        evidence |= BattleRules.CLIPPED;
        finish(input.now + 1);
      } else journal.note("particleNoEnd");
    }
  }

  private void reset() {
    snapArcs.clear();
    snapPassengers.clear();
  }

  private void beforeStates(int tick) throws IOException {
    if (!snapPassengers.isEmpty()) updateSnap();
  }

  private void regionsClosed(int tick) throws IOException {
    if (!snapArcs.isEmpty())
      snapArcs
          .values()
          .removeIf(
              a ->
                  tablesIn.endedMods.contains(a.serial)
                      || tablesIn.deleted.contains(a.handle)
                      || input.now - a.cast.time() > 6000);
  }

  private boolean healing(String k, boolean realTarget) {
    return "snapfire_firesnap_cookie".equals(k) && realTarget;
  }

  private boolean consume(Modifier m, int tick, int j) throws IOException {
    if (snapModifier(m, j, tick)) return true;
    return false;
  }

  private void move(Modifier m, int tick, int j, Cast c) throws IOException {
    if (c.source() != m.caster() || m.isAura() || !rules.enabled(c.key())) return;
    // Self-cast cookies hop directly. An ally first receives a
    // projectile. Only the recipient's hop starts the movement.
    boolean hop =
        "snapfire_firesnap_cookie".equals(c.key())
            && c.target() == m.parent()
            && m.name().equals("modifier_snapfire_firesnap_cookie_short_hop")
            && input.now >= c.time() - 100
            && input.now - c.time() < 2000;
    Point startPos = actors.previous[j];
    if ((hop) && startPos != null) {
      Point origin = startPos, requested = null;
      forceIndex.forced.put(
          m.serial(),
          new Motion(
              c, j, Math.max(input.now, c.time()), origin, input.mask(game.hero(j)), requested));
    }
  }

  private record SelfCast(int slot, String skill, int tick) {}

  private record SelfStart(int cast, int from, int normal) {}

  private final Map<SelfCast, Integer> candidates = new HashMap<>();
  private final Map<String, SelfStart> live = new HashMap<>();

  private void candidate(int i, Object[] c, String skill) {
    if (skill == null || (int) c[2] < 0 || !good((int) c[6])) return;
    SelfCast ref = new SelfCast((int) c[2], skill, (int) c[8]);
    candidates.merge(ref, i, (a, b) -> -1);
  }

  private void interval(Object[] e, String k, Set<Integer> measured) throws IOException {
    if (!rules.statusChannel(k)
        || !("modifier_" + k).equals(e[5])
        || e[3] == null
        || !e[3].equals(e[4])) return;
    int slot = input.slot((String) e[4]);
    if (slot < 0) return;
    int time = millis(((Number) e[1]).doubleValue());
    String id = k + "/" + slot;
    if ("modifier_add".equals(e[2])) {
      live.remove(id);
      int i = candidates.getOrDefault(new SelfCast(slot, k, (int) e[0]), -1);
      if (i < 0 || measured.contains(i)) return;
      Object[] c = journal.casts.get(i);
      if (Math.abs(time - (int) c[0]) > 70) return;
      int normal =
          e[7] instanceof Number n && n.doubleValue() > 0
              ? millis(n.doubleValue())
              : BattleCatalog.channel(k, (int) c[9]);
      live.put(id, new SelfStart(i, time, normal));
    } else if ("modifier_remove".equals(e[2])) {
      SelfStart start = live.remove(id);
      if (start == null || time < start.from || !measured.add(start.cast)) return;
      Object[] c = journal.casts.get(start.cast);
      journal.add(journal.channels, start.from, time, start.cast, start.normal, c[6], 0, 0, -1);
    }
  }

  private boolean ended(int serial, Motion m, int tick) throws IOException {
    boolean ended = tablesIn.endedMods.contains(serial);
    int end = input.now;
    if (!ended && input.now - m.start() < 6000) return false;
    Entity hero = game.hero(m.target());
    Point p = position(hero);
    if (p == null || m.from().distance(p) < 1 || !tablesIn.endedMods.contains(serial)) return true;
    if (("snapfire_firesnap_cookie".equals(m.cast().key())) && input.now <= m.start()) return true;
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
          l.flags()
              | (l.type().equals("heal") && "snapfire_firesnap_cookie".equals(l.name())
                  ? 1 << 20
                  : 0),
          -1);
    }
  }

  private void launch(
      Launch l, String k, Entity source, Entity dest, Point p, int actor, int target)
      throws IOException {
    if (dest == null || p == null || position(dest) == null) {
      journal.note("missingEndpoints");
      return;
    }
    actor = flying.actor(l, actor);
    if (actor == -2) return;
    Cast c = null;
    if (!l.attack()) {
      String bounce =
          l.origin() != null && l.source() == 0 && l.ability() == 0
              ? rules.talentFlight(l.resource(), l.speed(), castIndex.talents.values())
              : null;
      if (bounce != null) {
        // The talent identifies the effect, not a particular
        // active cast or the hero who owned the previous target.
        k = bounce;
      } else if (k != null) c = castIndex.closest(k, l.source(), l.ability(), 3500);
      else c = matchResource(l.resource(), l.source(), 6000);
      if (c != null) {
        k = c.key();
        if (!good(l.source()) || l.source() == c.source()) actor = c.slot();
      }
      if (k == null) k = rules.linear(l.resource());
      if (k == null) {
        journal.unknown("trackingNoSpell", l.resource(), game.unitName(source));
        return;
      }
    } else if (actor < 0) return;
    else if ("hero_snapfire_shells_projectile".equals(l.resource())) k = "snapfire_lil_shredder";
    int vis = input.mask(source) & input.mask(dest);
    if (travel.tracking.size() > 4096 || travel.tracking.containsKey(l.id())) {
      journal.note("trackingReuse");
      return;
    }
    // A targeted projectile with the very same ability and actor is
    // stronger evidence than an order, including a missing log target.
    if (c != null
        && !good(c.target())
        && l.source() == c.source()
        && l.ability() == c.ability()
        && Math.abs(c.time() - input.now) <= 70
        && good(l.ability())) {
      Object[] row = journal.casts.get(c.id());
      if ((int) row[16] == 0) {
        Point aim = position(dest);
        row[3] = target;
        row[7] = l.target();
        row[16] = BattleRules.PROJECTILE;
        row[17] = x(aim);
        row[18] = y(aim);
        row[19] = Math.max(c.time(), input.now);
      } else if ((int) row[7] != l.target()) {
        row[3] = -1;
        row[7] = 0;
        row[16] = -1;
        row[17] = 0;
        row[18] = 0;
      }
    }
    Flight track = new Flight(l, p, actor, target, c == null ? -1 : c.id(), journal.key(k), vis);
    travel.tracking.put(l.id(), track);
  }

  private final class Flight extends Tracking {
    Flight(Launch m, Point p, int j, int k, int cast, int id, int vis) throws IOException {
      this(m, p, j, k, cast, id, vis, HeroSnapfireEvents.this.input.now);
    }

    Flight(Launch m, Point p, int j, int k, int cast, int id, int vis, int at) throws IOException {
      super(game.profile, "snapfire", journal, m, p, j, k, cast, id, vis, at);
      path.at(at, p, vis, false);
    }

    boolean advance() throws IOException {
      Entity dest = input.entity(launch.target());
      Point end = position(dest);
      Boolean dodge = launchData.dodges.get(launch.target());
      boolean dodged = dodge != null && launch.dodgeable() && (!dodge || launch.attack());
      int reason = 0;
      if (impact > from) reason = 4;
      else if (dodged) reason = 2;
      else if (end == null
          || tablesIn.deleted.contains(launch.target())
          || input.now - from > 15000) reason = 3;
      else {
        double length = pos.distance(end), step = (input.now - last) * launch.speed() / 1000d;
        if (step >= length) {
          pos = end;
          reason = 1;
        } else if (length > 0)
          pos =
              new Point(
                  (float) (pos.x() + (end.x() - pos.x()) * step / length),
                  (float) (pos.y() + (end.y() - pos.y()) * step / length));
        path.at(input.now, pos, input.mask(dest), false);
        last = input.now;
      }
      if (reason == 0) return false;
      if (input.now > from) finish(reason == 4 ? impact : input.now, reason);
      return true;
    }

    void publish(int end, int reason) throws IOException {
      emitted =
          a(
              from,
              end,
              name,
              actor,
              target,
              launch.attack() ? 0 : 1,
              castId,
              launch.source(),
              launch.target(),
              launch.id(),
              origin.ix(),
              origin.iy(),
              launch.speed(),
              path.data,
              visibility,
              reason,
              launch.ability());
      journal.add(journal.flights, emitted);
    }

    void nativeArrival(Point destination, int destinationMask) throws IOException {
      if (input.now < from) return;
      // Point-blank legs can be emitted and complete within one
      // packet. Keep the real hop without creating a visible frame.
      path.at(input.now, destination, destinationMask, false);
      if (emitted == null) finish(input.now, 1);
      else {
        emitted[1] = input.now;
        emitted[15] = 1;
      }
    }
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
      if (i == 2 && (SNAP_BLOB.equals(p.name) || SNAP_LINGER.equals(p.name))) p.speed = v.getX();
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

  private final ArrayList<Shot> arrivals = new ArrayList<>();

  private void arrivals() throws IOException {
    arrivals.clear();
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
    } else arrivals.add(shot);
    journal.add(journal.flights, row);
  }

  private void destroy(int id, Particle p) throws IOException {
    if (p.shot != null) finishShot(p.shot, id, input.now, false);
  }

  private void clipped(int id, Particle p) throws IOException {
    if (p.shot != null) finishShot(p.shot, id, input.now + 1, true);
  }

  private void particleStart(int id, Particle p) throws IOException {
    if (SNAP_BLOB.equals(p.name) || SNAP_LINGER.equals(p.name) || SNAP_LAND.equals(p.name)) {
      snapParticle(id, p);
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
    if (p.shot != null) {
      if (input.now - p.shot.from > 5000) {
        journal.note("shotNoEnd");
        return true;
      }
      return false;
    }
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
