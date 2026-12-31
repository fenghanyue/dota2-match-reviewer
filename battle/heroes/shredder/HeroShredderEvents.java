package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleFlightIndex.Tracking;
import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.wire.shared.demo.proto.DemoUserMessages.CUserMsg_ParticleManager;

/** Match-local evidence and event handlers for shredder. */
final class HeroShredderEvents {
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
  private final BattleMarkers markers;
  private final BattleFlightIndex travel;
  private final BattleLinkIndex beams;
  private final BattleMotionIndex forceIndex;
  private final BattleAttributes traits;
  private final BattleUnitEvents unitFilters;
  private final BattleLaunchEvents flying;

  static void install(BattleRegistry registry) {
    new HeroShredderEvents(registry);
  }

  private HeroShredderEvents(BattleRegistry registry) {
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
    markers = registry.require(BattleMarkers.class);
    travel = registry.require(BattleFlightIndex.class);
    beams = registry.require(BattleLinkIndex.class);
    forceIndex = registry.require(BattleMotionIndex.class);
    traits = registry.require(BattleAttributes.class);
    unitFilters = registry.require(BattleUnitEvents.class);
    flying = registry.require(BattleLaunchEvents.class);
    registry.require(BattleRegions.class).register("shredder", Region::new);
    registry.require(BattleCycle.class).reset.on("shredder", 0, this::reset);
    registry
        .require(BattleObjectEvents.class)
        .afterSampling
        .on("shredder", 40, this::afterSampling);
    registry
        .require(BattleObjectEvents.class)
        .regionsClosed
        .on("shredder", 20, this::regionsClosed);
    registry.require(BattleModifierEvents.class).carrier.on("shredder", this::carrier);
    registry.require(BattleModifierEvents.class).unit.on("shredder", this::unit);
    registry.require(BattleControllerEvents.class).ended.on("shredder", this::ended);
    registry.require(BattleLaunchEvents.class).launch.on("shredder", this::launch);
    registry.require(BattleLinearEvents.class).open.on("shredder", this::open);
    registry.require(BattleLinearEvents.class).stop.on("shredder", this::stop);
    registry.require(BattleLinearEvents.class).clip.on("shredder", this::clip);
    registry.require(BattleParticleEvents.class).control.on("shredder", this::control);
    registry.require(BattleParticleEvents.class).advance.on("shredder", this::advanceParticle);
  }

  private static final String TIMBER = "shredder_timber_chain",
      WHIRL = "shredder_whirling_death",
      CHAKRAM = "shredder_chakram";
  private static final String CHAIN_PARTICLE = "shredder_timberchain";

  private void timberChain(int id, Particle p, int tick) throws IOException {
    if (p.origin == null
        || p.binding != p.caster
        || p.axis == null
        || !(p.speed > 0 && p.speed < 8000)) return;
    Cast c = castIndex.closest(TIMBER, p.caster, 0, 1200);
    if (c == null
        || c.slot() < 0
        || Math.abs(p.created - c.time()) > 120
        || markers.flashes.contains(c.id())) return;
    // CP1 initially gives the ray. It later binds back to the caster
    // on a miss, or snaps to the actual contact tree. Only the paired
    // tree particle and motion controller prove an anchored pull.
    boolean missed = p.victim == c.source();
    Modifier pull = null;
    int turn = input.now;
    if (!missed) {
      for (Modifier m : tablesIn.pendingMods)
        if (m.parent() == c.source()
            && m.caster() == c.source()
            && m.ability() == c.ability()
            && ("modifier_" + TIMBER).equals(m.name())) pull = m;
      // A point-blank pull can begin and end between network
      // snapshots. Both combat-log transitions and the paired
      // tree are still required when there is no modifier serial.
      turn =
          modifierTime(
              c.slot(),
              tick,
              "modifier_" + TIMBER,
              "modifier_add",
              pull == null ? Integer.MIN_VALUE : input.now);
      if (turn == Integer.MIN_VALUE && !effects.endedParticles.contains(id)) return;
    }
    float distance = p.axis.distance(p.origin);
    if (!(distance > 0 && distance < 8000)) return;
    boolean latched = !missed && turn != Integer.MIN_VALUE;
    turn = Math.max(c.time(), latched ? turn : input.now);
    float scale = p.speed / distance;
    journal.add(
        journal.flights,
        c.time(),
        turn,
        journal.key(TIMBER),
        c.slot(),
        -1,
        2,
        c.id(),
        c.source(),
        0,
        id,
        p.origin.x(),
        p.origin.y(),
        (p.axis.x() - p.origin.x()) * scale,
        (p.axis.y() - p.origin.y()) * scale,
        0,
        0,
        distance,
        0,
        0,
        0,
        BattleRules.PARTICLE,
        missed ? 1 : 0);
    markers.flashes.add(c.id());
    p.used = true;
    if (!latched || actors.previous[c.slot()] == null || p.end == null) return;
    for (Particle tree : effects.particles.values())
      if (tree.age == 0
          && (TIMBER + "_tree").equals(tree.name)
          && tree.caster == c.source()
          && p.end.near(tree.origin)) {
        actors.paths[c.slot()].speedHint = p.speed;
        Point from = c.tick() == tick ? p.origin : actors.previous[c.slot()];
        actors.paths[c.slot()].at(turn, from, actors.previousHeroMask[c.slot()], false);
        forceIndex.forced.put(
            pull == null ? ~id : pull.serial(),
            new Motion(c, c.slot(), turn, from, input.mask(input.entity(c.source())), tree.origin));
        break;
      }
  }

  private void whirlingDeath(Particle p) throws IOException {
    if (p.origin == null
        || p.binding != p.caster
        || p.victim != p.caster
        || p.width <= 0
        || p.width > 4000) return;
    Cast c = castIndex.closest(WHIRL, p.caster, 0, 100);
    if (c == null || c.slot() < 0 || !markers.flashes.add(c.id())) return;
    // Whirling Death resolves during the pull. CP0 is the point at
    // activation, before the hero advances again in the same packet.
    int proof = BattleRules.INSTANT | BattleRules.PARTICLE | BattleRules.SPECIAL | BattleRules.SIZE;
    journal.add(
        journal.regions,
        c.time(),
        c.time(),
        c.id(),
        c.source(),
        p.origin.x(),
        p.origin.y(),
        p.width,
        0,
        input.mask(input.entity(c.source())),
        proof,
        c.time(),
        List.of(),
        List.of(),
        BattleRules.RING,
        c.time(),
        0,
        0,
        0,
        c.time(),
        -1,
        p.width,
        325 + traits.areaBonus(c),
        input.now,
        input.now,
        -1);
    p.used = true;
  }

  private static final String CHAKRAM_RETURN = CHAKRAM + "_return";

  private record ChakramReturn(int particle, int radius) {}

  private final Map<Integer, Integer> chakramTurns = new HashMap<>();

  // The return is an anonymous TE_ProjectileLoc even on automatic
  // recall. Require its CP0, CP6 target and CP2 speed, plus the original
  // disc's retiring thinker or linear projectile in the same packet.
  private void chakramReturn(int id, Particle p, int tick) throws IOException {
    p.used = true;
    if (!good(p.caster)
        || p.binding != p.caster
        || p.origin == null
        || !(p.rx > 0 && p.rx <= 4000 && p.rx == p.ry && p.rx == p.rz)
        || p.width <= 0) return;
    Launch shot = null;
    for (Launch l : launchData.launches)
      if (l.target() == p.caster
          && !l.attack()
          && l.origin() != null
          && l.source() == 0
          && l.ability() == 0
          && l.speed() == p.width
          && p.origin.near(l.origin())) {
        if (shot != null) return;
        shot = l;
      }
    if (shot == null || travel.tracking.containsKey(shot.id()) || travel.tracking.size() > 4096)
      return;
    Cast c = null;
    for (Area a : areaRows.active.values())
      if (a.cast.source() == p.caster
          && CHAKRAM.equals(a.cast.key())
          && (tablesIn.endedMods.contains(a.serial) || tablesIn.deleted.contains(a.parent))
          && p.origin.near(a.center)) {
        if (c != null) return;
        c = a.cast;
      }
    for (int h : launchData.stops) {
      Object[] row = travel.linear.get(h);
      if (row == null || (int) row[6] < 0 || (int) row[7] != p.caster) continue;
      Cast linked = castIndex.byAbility.get((int) journal.casts.get((int) row[6])[6]);
      if (linked == null || !CHAKRAM.equals(linked.key()) || (int) row[6] != linked.id()) continue;
      if (c != null && c != linked) return;
      c = linked;
    }
    if (c == null || c.slot() < 0 || chakramTurns.containsKey(c.id())) return;
    Cast recall = castIndex.closest("shredder_return_chakram", c.source(), 0, 100);
    int at =
        recall != null && recall.tick() == tick ? Math.min(input.now, recall.time()) : input.now;
    at = Math.max(at, c.time());
    chakramTurns.put(c.id(), at);
    beams.movementMarkers.add(shot);
    Launch bound =
        new Launch(
            shot.id(),
            c.source(),
            shot.target(),
            c.ability(),
            shot.speed(),
            CHAKRAM_RETURN,
            shot.origin(),
            false,
            false);
    Flight track =
        new Flight(bound, shot.origin(), c.slot(), c.slot(), c.id(), journal.key(CHAKRAM), 0, at);
    track.saw = new ChakramReturn(id, Math.round(p.rx));
    if (effects.endedParticles.contains(id)) track.finish(at, 1);
    else travel.tracking.put(shot.id(), track);
  }

  private final class Region extends Area {
    Region(Cast cast, int parent, int serial, int start, int duration, Point center, int flags) {
      super(
          game.profile,
          "shredder",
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
        finish(chakramTurns.getOrDefault(cast.id(), input.now));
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
    chakramTurns.clear();
  }

  private void afterSampling(int tick) throws IOException {
    if (!launchData.launches.isEmpty() && rules.enabled(CHAKRAM))
      for (var pair : effects.particles.entrySet())
        if (CHAKRAM_RETURN.equals(pair.getValue().name) && !pair.getValue().used)
          chakramReturn(pair.getKey(), pair.getValue(), tick);
  }

  private void regionsClosed(int tick) throws IOException {
    chakramTurns.clear();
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
    int start =
        CHAKRAM.equals(c.key()) && rules.enabled(CHAKRAM)
            ? input.now
            : Math.abs(c.time() - input.now) <= 70 ? c.time() : input.now;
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

  private boolean ended(int serial, Motion m, int tick) throws IOException {
    boolean ended = tablesIn.endedMods.contains(serial);
    int end = input.now;
    if (TIMBER.equals(m.cast().key())) {
      end =
          modifierTime(
              m.target(),
              tick,
              "modifier_" + TIMBER,
              "modifier_remove",
              ended ? input.now : Integer.MIN_VALUE);
      if (serial < 0) ended = end >= m.start();
    }
    if (!ended && input.now - m.start() < 6000) return false;
    Entity hero = game.hero(m.target());
    Point p = position(hero);
    if (TIMBER.equals(m.cast().key())) {
      actors.paths[m.target()].speedHint = 0;
      if (handle(hero) == m.cast().source() && p != null && ended) {
        // A successful arrival can displace the unit from
        // blocked terrain. A tree-break particle at the same
        // anchor takes precedence over the resulting gap.
        boolean interrupted = p.distance(m.requested()) > 160;
        if (interrupted)
          for (Particle tree : effects.particles.values())
            if (tree.age == 1
                && "shredder_tree_dmg".equals(tree.name)
                && tree.caster == m.cast().source()
                && m.requested().near(tree.origin)) interrupted = false;
        if (end >= m.start())
          journal.add(
              journal.moves,
              m.start(),
              end,
              m.cast().id(),
              m.target(),
              x(m.from()),
              y(m.from()),
              x(p),
              y(p),
              m.visibility() & input.mask(hero),
              x(m.requested()),
              y(m.requested()),
              (interrupted ? -1 : 1) * Math.abs(serial));
      }
      return true;
    }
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
    ChakramReturn saw;

    Flight(Launch m, Point p, int j, int k, int cast, int id, int vis) throws IOException {
      this(m, p, j, k, cast, id, vis, HeroShredderEvents.this.input.now);
    }

    Flight(Launch m, Point p, int j, int k, int cast, int id, int vis, int at) throws IOException {
      super(game.profile, "shredder", journal, m, p, j, k, cast, id, vis, at);
      path.at(at, p, vis, false);
    }

    boolean advance() throws IOException {
      Entity dest = input.entity(launch.target());
      Point end = position(dest);
      Boolean dodge = launchData.dodges.get(launch.target());
      boolean dodged = dodge != null && launch.dodgeable() && (!dodge || launch.attack());
      int reason = 0;
      if (saw != null && effects.endedParticles.contains(saw.particle)) {
        int at =
            Math.min(
                input.now,
                modifierTime(
                    actor,
                    game.previousTick(),
                    "modifier_" + CHAKRAM + "_disarm",
                    "modifier_remove",
                    input.now));
        if (end != null) path.at(at, end, input.mask(dest), false);
        if (at > from) finish(at, 1);
        return true;
      }
      if (impact > from) reason = 4;
      else if (dodged) reason = 2;
      else if (end == null
          || tablesIn.deleted.contains(launch.target())
          || input.now - from > 15000) reason = 3;
      else {
        double length = pos.distance(end), step = (input.now - last) * launch.speed() / 1000d;
        if (step >= length) {
          pos = end;
          if (saw == null) reason = 1;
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
      if (saw != null)
        emitted =
            a(
                from,
                end,
                name,
                actor,
                target,
                1,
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
                launch.ability(),
                saw.particle,
                saw.radius);
      else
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

  private void open(Linear l) throws IOException {
    Cast cast = lineCast(l);
    String k = cast == null ? rules.linear(l.resource()) : cast.key();
    if (k == null) {
      journal.unknown("linearNoSpell", l.resource(), game.unitName(input.entity(l.source())));
      return;
    }
    int actor = input.slot(l.source());
    if (travel.linear.size() > 4096) {
      journal.note("linearOverflow");
      return;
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
    if (cast != null && CHAKRAM.equals(k) && rules.enabled(k)) {
      if (!launchData.stops.contains(l.id())) line[0] = Math.min(input.now, cast.time());
      line[18] = line[19] = traits.radius(cast);
    }
    travel.linearSources.put(l.id(), "shredder");
    if (travel.linear.put(l.id(), line) != null) journal.note("linearReuse");
  }

  private void stop(int h, Object[] row) throws IOException {
    if (row != null && (int) row[0] <= input.now) {
      // A same-tick destroy still proves a launch. A zero length
      // interval must not invent visible travel or a hit.
      row[1] = chakramTurns.getOrDefault((int) row[6], input.now);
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
    return matchResource(l.resource(), l.source(), 3500);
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
      if (CHAIN_PARTICLE.equals(p.name)) {
        if (i == 1 && p.axis == null) p.axis = p.end;
        if (i == 2) p.speed = v.getX();
      } else if (i == 3) p.axis = world(v.getX(), v.getY());
      if (i == 2 && v.getX() == v.getY()) p.width = v.getX();
      if (i == BattleRules.radiusPoint(p.name)) {
        p.rx = v.getX();
        p.ry = v.getY();
        p.rz = v.getZ();
      }
    } else if (m.hasUpdateParticleEnt()) {
      var cp = m.getUpdateParticleEnt();
      if (cp.getControlPoint() == 6 && CHAKRAM_RETURN.equals(p.name))
        p.binding = cp.getEntityHandle();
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
    if (WHIRL.equals(p.name) && rules.enabled(WHIRL)) {
      whirlingDeath(p);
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
    if (CHAIN_PARTICLE.equals(p.name) && rules.enabled(TIMBER)) {
      timberChain(id, p, tick);
      if (p.used || input.now - p.created > 1200 || effects.endedParticles.contains(id))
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

  private int modifierTime(int actor, int tick, String mod, String action, int fallback) {
    // Keep the combat clock when the pull and a cast are delivered
    // in the same entity packet but happened on distinct game ticks.
    for (int i = game.events().size() - 1; i >= 0; i--) {
      Object[] e = (Object[]) game.events().get(i);
      if ((int) e[0] != tick) break;
      if (action.equals(e[2]) && mod.equals(e[5]) && Objects.equals(game.heroName(actor), e[4])) {
        int t = millis(((Number) e[1]).doubleValue() - game.startTime());
        if (Math.abs(t - input.now) <= 70) return t;
      }
    }
    return fallback;
  }
}
