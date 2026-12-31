package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleFlightIndex.Tracking;
import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.processor.runner.Context;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;
import skadistats.clarity.wire.shared.demo.proto.DemoUserMessages.CUserMsg_ParticleManager;

/** Match-local evidence and event handlers for kez. */
final class HeroKezEvents {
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
  private final BattleAttributes traits;
  private final BattleLaunchEvents flying;

  static void install(BattleRegistry registry) {
    new HeroKezEvents(registry);
  }

  private HeroKezEvents(BattleRegistry registry) {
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
    traits = registry.require(BattleAttributes.class);
    flying = registry.require(BattleLaunchEvents.class);
    registry.require(BattleCycle.class).reset.on("kez", 0, this::reset);
    registry.require(BattleCycle.class).openingSlots.on("kez", 0, this::openingSlots);
    registry.require(BattleCycle.class).beforePositions.on("kez", 10, this::beforePositions);
    registry
        .require(BattleLogEvents.class)
        .combat
        .on("kez", 0, this::combat, "damage", "modifier_add", "modifier_remove");
    registry.require(BattleButtonEvents.class).order.on("kez", 0, this::order);
    registry.require(BattleModifierEvents.class).consume.on("kez", 130, this::consume);
    registry.require(BattleLaunchEvents.class).packet.on("kez", 0, this::packet);
    registry.require(BattleLaunchEvents.class).anonymous.on("kez", 0, this::anonymous);
    registry.require(BattleLaunchEvents.class).launch.on("kez", this::launch);
    registry.require(BattleParticleEvents.class).control.on("kez", this::control);
    registry.require(BattleParticleEvents.class).advance.on("kez", this::advanceParticle);
    registry.require(BattleTableEvents.class).endAt.on("kez", this::endAt);
  }

  private static final String KEZ_ECHO = "kez_echo_slash",
      KEZ_DANCE = "kez_raptor_dance",
      KEZ_PARRY = "kez_shodo_sai",
      KEZ_VEIL = "kez_ravens_veil",
      KEZ_CLAW = "kez_grappling_claw",
      KEZ_BLADE = "kez_kazurai_katana",
      KEZ_RUSH = "kez_falcon_rush",
      KEZ_PULL = "modifier_kez_grappling_claw_movement";
  private static final String KEZ_STRIKE = "kez_katana_echo_strike",
      KEZ_WAVE = "kez_hungering_blades",
      KEZ_GUARD = "kez_parry",
      KEZ_SMOKE = "kez_sai_ultimate_wave",
      KEZ_HOOK = "kez_kunai";
  private final Map<Integer, Point> kezTrees = new HashMap<>();
  private final Map<Integer, Object[]> kezHooks = new HashMap<>();
  private int kezSlot = -1,
      kezEchoTime = -1,
      kezDanceTime = -1,
      kezAttack,
      kezPreviousMs,
      kezPullStart = -1,
      kezPullEnd = -1;
  private Object[] kezRush, kezDash;

  private boolean kezModifier(Modifier m, int tick) throws IOException {
    int target = input.slot(m.parent());
    if (target < 0 || m.isAura() || input.slot(m.caster()) != kezSlot) return false;
    String skill =
        switch (m.name()) {
          case "modifier_kez_falcon_rush" -> KEZ_RUSH;
          case KEZ_PULL -> KEZ_CLAW;
          case "modifier_kez_raptor_dance_immune" -> KEZ_DANCE;
          case "modifier_kez_katana_shard_debuff" -> KEZ_BLADE;
          case "modifier_kez_shodo_sai_parry" -> KEZ_PARRY;
          case "modifier_kez_ravens_veil_buff", "modifier_kez_ravens_veil_blind" -> KEZ_VEIL;
          case "modifier_kez_switch_weapons_flutter_sai",
                  "modifier_kez_switch_weapons_flutter_katana" ->
              "kez_switch_weapons";
          case "modifier_bashed", "modifier_stunned", "modifier_kez_shodo_sai_mark" ->
              input.spell(input.entity(m.ability()));
          default -> null;
        };
    if (skill == null
        || !skill.startsWith("kez_")
        || !rules.enabled(skill)
        || !skill.equals(input.spell(input.entity(m.ability())))) return false;
    timedLink(m, target, kezSlot, skill, tick);
    if (KEZ_RUSH.equals(skill) && target == kezSlot)
      kezRush = intervals.heroEffects.get(m.serial());
    return true;
  }

  // A dash needs a real target order, the live buff, and movement at the
  // rush speed towards that entity. The repeated projectile is independent.
  private void kezMotion() throws IOException {
    Entity actor = game.hero(kezSlot), target = input.entity(kezAttack);
    Point a = actors.previous[kezSlot], b = position(actor), goal = position(target);
    int from = kezPreviousMs, dt = input.now - from;
    kezPreviousMs = input.now;
    if (dt == 0) return;
    if (kezRush == null
        || (int) kezRush[9] >= 0
        || from < (int) kezRush[0]
        || a == null
        || b == null
        || goal == null
        || dt < 25
        || dt > 110
        || integer(n(target, "m_iHealth"), 0) <= 0
        || integer(n(target, "m_iTeamNum"), 0) == integer(n(actor, "m_iTeamNum"), -1)) {
      kezDash = null;
      return;
    }
    Cast c = castIndex.byAbility.get((int) kezRush[11]);
    float distance = a.distance(b);
    if (c == null
        || !KEZ_RUSH.equals(c.key())
        || from < c.time()
        || distance < dt * .62f
        || distance > dt * 1.1f
        || a.distance(goal) - b.distance(goal) < .5f * distance) {
      kezDash = null;
      return;
    }
    int vis = input.mask(actor) & input.mask(target);
    if (kezDash != null
        && (int) kezDash[1] == from
        && (int) kezDash[2] == c.id()
        && (int) kezDash[10] == kezAttack) {
      kezDash[1] = input.now;
      kezDash[6] = b.ix();
      kezDash[7] = b.iy();
      kezDash[8] = (int) kezDash[8] & vis;
    } else {
      kezDash =
          a(
              from,
              input.now,
              c.id(),
              kezSlot,
              a.ix(),
              a.iy(),
              b.ix(),
              b.iy(),
              vis,
              input.slot(kezAttack),
              kezAttack);
      journal.add(journal.moves, kezDash);
    }
  }

  // CP1 is attached to the actual unit. For tree casts the projectile has
  // no target handle, so require its target_loc to agree with that CP.
  private void kezHook(int id, Particle p) throws IOException {
    Object[] row = kezHooks.get(id);
    if (row == null
        && p.age == 0
        && p.origin != null
        && p.end != null
        && p.binding == p.caster
        && p.speed > 0
        && p.speed < 8000) {
      Cast c = castIndex.closest(KEZ_CLAW, p.caster, 0, 100);
      if (c == null || c.slot() != kezSlot || c.tick() != input.packetTick) return;
      boolean unit = good(p.victim);
      if (unit) {
        if (good(c.target()) && c.target() != p.victim
            || launchData.launches.stream()
                .noneMatch(
                    l ->
                        l.source() == c.source()
                            && l.ability() == c.ability()
                            && l.target() == p.victim
                            && l.speed() == p.speed)) return;
      } else if (!p.end.near(kezTrees.get(c.ability()))) return;
      int vis =
          input.mask(input.entity(c.source())) & (unit ? input.mask(input.entity(p.victim)) : 15);
      row =
          a(
              c.time(),
              c.time(),
              c.id(),
              unit ? p.victim : 0,
              p.origin.x(),
              p.origin.y(),
              0,
              0,
              vis,
              BattleRules.SPECIAL | BattleRules.PARTICLE | BattleRules.VECTOR,
              c.time(),
              new ArrayList<Integer>(),
              List.of(),
              BattleRules.BAND,
              input.now,
              0,
              p.end.x(),
              p.end.y(),
              c.time(),
              0,
              p.speed);
      journal.add(journal.regions, row);
      kezHooks.put(id, row);
    }
    if (row == null) return;
    row[1] = Math.max((int) row[0], input.now);
    if (good((int) row[3]) && p.end != null && p.dirty) {
      @SuppressWarnings("unchecked")
      List<Integer> samples = (List<Integer>) row[11];
      journal.point();
      samples.add((int) row[1]);
      samples.add(p.end.ix());
      samples.add(p.end.iy());
      samples.add(input.mask(input.entity((int) row[3])));
    }
  }

  private void kezParticle(Particle p) throws IOException {
    if (p.origin == null || input.slot(p.caster) != kezSlot) return;
    String skill =
        switch (p.name) {
          case KEZ_STRIKE -> KEZ_ECHO;
          case KEZ_WAVE -> KEZ_DANCE;
          case KEZ_GUARD -> KEZ_PARRY;
          case KEZ_SMOKE -> KEZ_VEIL;
          default -> null;
        };
    if (skill == null || !rules.enabled(skill)) return;
    boolean echo = KEZ_ECHO.equals(skill),
        dance = KEZ_DANCE.equals(skill),
        guard = KEZ_PARRY.equals(skill);
    Cast c = castIndex.closest(skill, p.caster, 0, echo ? 4000 : dance ? 2000 : 100);
    if (c == null
        || c.slot() != kezSlot
        || (guard || KEZ_VEIL.equals(skill)) && c.tick() != input.packetTick) return;
    int at = echo ? kezEchoTime : dance ? kezDanceTime : c.time();
    if (at < 0 || Math.abs(at - input.now) > 100) at = input.now;
    at = Math.max(c.time(), at);
    int shape = echo ? BattleRules.BAND : guard ? BattleRules.CONE : 0;
    int size = Math.round(p.width);
    Point axis = guard ? p.axis : echo ? p.end : null;
    // Echo CP1 includes the end cap. Keep the recorded axis and CP2
    // half-width, even on the extra talent strike or an empty swing.
    if (echo && (axis == null || size <= 0 || size > 800 || p.origin.distance(axis) > 3000)
        || guard && (axis == null || size <= 0 || size > 1000 || p.binding != c.source())
        || dance && (size <= 0 || size != traits.radius(c))
        || KEZ_VEIL.equals(skill) && (!(p.speed > 0 && p.speed < 5000) || size <= 0 || size > 5000))
      return;
    int proof =
        BattleRules.PARTICLE
            | BattleRules.SPECIAL
            | BattleRules.INSTANT
            | BattleRules.SIZE
            | (axis == null ? 0 : BattleRules.VECTOR);
    journal.add(
        journal.regions,
        at,
        at,
        c.id(),
        c.source(),
        p.origin.x(),
        p.origin.y(),
        size,
        0,
        input.mask(input.entity(c.source())),
        proof,
        at,
        List.of(),
        List.of(),
        shape,
        input.now,
        0,
        x(axis),
        y(axis),
        at,
        0,
        p.speed);
  }

  private static boolean anonymousEcho(Launch l) {
    return !l.attack()
        && l.origin() != null
        && l.source() == 0
        && l.ability() == 0
        && l.speed() == 2000
        && l.resource().isEmpty();
  }

  private Cast falconEcho(Launch l) {
    // updateObjects has advanced newly created particles to age one.
    // Use the full coordinates, not the rounded map point. Two
    // launches at the same target can start less than a unit apart.
    Particle echo = null;
    for (Particle p : effects.particles.values()) {
      if (p.age != 1 || !rules.binding(p.name, p.owner, p.binding) || !l.origin().equals(p.origin))
        continue;
      if (echo != null) return null;
      echo = p;
    }
    if (echo == null) return null;
    for (Launch other : launchData.launches)
      if (other != l && anonymousEcho(other) && other.origin().equals(echo.origin)) return null;
    Cast found = null;
    for (Cast c : castIndex.recent) {
      if (c.source() != echo.owner || !"kez_falcon_rush".equals(c.key()) || c.time() > input.now)
        continue;
      if (found != null) return null;
      found = c;
    }
    return found;
  }

  private void reset() {
    kezHooks.clear();
    kezTrees.clear();
    kezAttack = 0;
    kezSlot = -1;
    kezRush = kezDash = null;
  }

  private void openingSlots(int t) {
    kezSlot = input.slot("kez");
  }

  private void beforePositions(boolean synthetic) throws IOException {
    if (kezSlot >= 0) {
      // An interpolated tick repeats the preceding snapshot. Including
      // it would double the measured speed on the next real packet.
      if (!synthetic) kezMotion();
      kezTrees.clear();
      kezEchoTime = kezDanceTime = kezPullStart = kezPullEnd = -1;
    }
  }

  private void combat(
      int t,
      CombatLogEntry e,
      String type,
      String actor,
      String target,
      String k,
      boolean realActor,
      boolean realTarget) {
    if (game.active()
        && realActor
        && "kez".equals(actor)
        && type.equals("damage")
        && e.getValue() > 0) {
      if (KEZ_ECHO.equals(k)) kezEchoTime = input.logTime(e);
      if (KEZ_DANCE.equals(k)) kezDanceTime = input.logTime(e);
    }
    if (game.active()
        && realActor
        && realTarget
        && "kez".equals(actor)
        && actor.equals(target)
        && KEZ_PULL.equals(k)) {
      if ("modifier_add".equals(type)) kezPullStart = input.logTime(e);
      if ("modifier_remove".equals(type)) kezPullEnd = input.logTime(e);
    }
  }

  private void order(Context ctx, CDOTAUserMsg_SpectatorPlayerUnitOrders o) {
    if (kezSlot >= 0 && !o.getQueue())
      for (int i = 0; i < Math.min(o.getUnitsCount(), 64); i++) {
        if (input.slot(handle(input.index(o.getUnits(i)))) == kezSlot)
          kezAttack = o.getOrderType() == 4 ? handle(input.index(o.getTargetIndex())) : 0;
      }
  }

  private boolean consume(Modifier m, int tick, int j) throws IOException {
    return kezSlot >= 0 && kezModifier(m, tick);
  }

  private void packet(CDOTAUserMsg_TE_Projectile m) {
    if (game.active()
        && kezSlot >= 0
        && input.slot(m.getSource()) == kezSlot
        && m.hasTargetLoc()
        && !good(m.getTarget())
        && KEZ_CLAW.equals(input.spell(input.entity(m.getAbility())))
        && rules.enabled(KEZ_CLAW))
      kezTrees.put(m.getAbility(), world(m.getTargetLoc().getX(), m.getTargetLoc().getY()));
  }

  private String anonymous(Launch l) {
    return anonymousEcho(l) ? "kez" : null;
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
      } else if (anonymousEcho(l)) {
        c = falconEcho(l);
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
    Flight(Launch m, Point p, int j, int k, int cast, int id, int vis) throws IOException {
      this(m, p, j, k, cast, id, vis, HeroKezEvents.this.input.now);
    }

    Flight(Launch m, Point p, int j, int k, int cast, int id, int vis, int at) throws IOException {
      super(game.profile, "kez", journal, m, p, j, k, cast, id, vis, at);
      path.at(at, p, vis, false);
    }

    void truncate() throws IOException {
      finish(input.now + 1, 5);
    }

    @Override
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
      if (i == 2 && KEZ_STRIKE.equals(p.name)) p.width = v.getY();
      if (i == 2 && KEZ_WAVE.equals(p.name)) p.width = v.getX();
      if (i == 2 && KEZ_HOOK.equals(p.name)) p.speed = v.getX();
      if (i == 1 && KEZ_GUARD.equals(p.name) && p.axis == null) p.axis = world(v.getX(), v.getY());
      if (i == 1 && KEZ_SMOKE.equals(p.name)) {
        p.width = v.getX();
        p.speed = v.getZ();
      }
      // The afterimage requires CP4 and CP7. CP0 must neither
      // supply a missing value nor overwrite either one.
      if (i == 0 && !"kez_sai_afterimage_tracking".equals(p.name)) {
        p.origin = world(v.getX(), v.getY());
        p.startZ = v.getZ();
      }
      if (i == 1) {
        p.end = world(v.getX(), v.getY());
        p.endZ = v.getZ();
      }
      if (i == 3) p.axis = world(v.getX(), v.getY());
      if (i == 4 && "kez_sai_afterimage_tracking".equals(p.name))
        p.origin = world(v.getX(), v.getY());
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
      if (cp.getControlPoint() == 7 && "kez_sai_afterimage_tracking".equals(p.name))
        p.binding = cp.getEntityHandle();
      if (cp.getControlPoint() == 0 && !"kez_sai_afterimage_tracking".equals(p.name)) {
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
      z.evidence |= BattleRules.SIZE;
      if (rules.enabled(z.cast.key())
          && BattleRules.impact(z.cast.key())
          && input.now - z.from > 100
          && !p.name.endsWith("_pre")) z.evidence |= BattleRules.TERMINAL;
    }
  }

  private boolean advanceParticle(int id, Particle p, int tick) throws IOException {
    if (kezSlot >= 0 && KEZ_HOOK.equals(p.name) && rules.enabled(KEZ_CLAW)) {
      kezHook(id, p);
      if (effects.endedParticles.contains(id) || input.now - p.created > 4000) {
        kezHooks.remove(id);
        return true;
      } else {
        p.age++;
        p.dirty = false;
      }
      return false;
    }
    if (kezSlot >= 0 && p.age == 0 && p.name.startsWith("kez_")) kezParticle(p);
    if (effects.endedParticles.contains(id)) {
      return true;
    }
    if (p.dirty) particleStart(id, p);
    p.dirty = false;
    return p.used || ++p.age > 3;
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
    intervals.register("kez", m);
    return row;
  }

  private int endAt(Object[] link, Modifier exact, int tick) {
    return statusTime(tick, (int) link[1], (int) link[3], exact.name(), false, input.now);
  }

  // Modifier serials determine identity. Use the combat clock only when the
  // event in this packet agrees with the source, victim and modifier.
  private int statusTime(
      int tick, int target, int actor, String kind, boolean start, int fallback) {
    if (target < 0 || actor < 0) return fallback;
    if (!intervals.motionTimes.isEmpty()) {
      Integer t =
          intervals.motionTimes.get(
              new MotionStamp(game.heroName(actor), game.heroName(target), kind, start));
      if (t != null && t >= 0 && Math.abs(t - input.now) <= 80) return t;
    }
    // This private motion controller is omitted from the visible event log.
    if (actor == kezSlot && target == actor && KEZ_PULL.equals(kind)) {
      int at = start ? kezPullStart : kezPullEnd;
      if (at >= 0 && Math.abs(at - input.now) <= 80) return at;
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
