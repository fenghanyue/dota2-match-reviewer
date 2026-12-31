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

/** Match-local evidence and event handlers for rattletrap. */
final class HeroRattletrapEvents {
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
  private final BattleMotionIndex forceIndex;
  private final BattleAttributes traits;
  private final BattleHitEvents damageIn;

  static void install(BattleRegistry registry) {
    new HeroRattletrapEvents(registry);
  }

  private HeroRattletrapEvents(BattleRegistry registry) {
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
    forceIndex = registry.require(BattleMotionIndex.class);
    traits = registry.require(BattleAttributes.class);
    damageIn = registry.require(BattleHitEvents.class);
    registry.require(BattleCycle.class).reset.on("rattletrap", 0, this::reset);
    registry.require(BattleCycle.class).beforeLogs.on("rattletrap", 20, this::beforeLogs);
    registry
        .require(BattleObjectEvents.class)
        .afterSampling
        .on("rattletrap", 50, this::afterSampling);
    registry
        .require(BattleLogEvents.class)
        .combat
        .on("rattletrap", 0, this::combat, "modifier_add", "modifier_remove");
    registry.require(BattleLogEvents.class).unitDamage.on("rattletrap", this::unitDamage);
    registry.require(BattleModifierEvents.class).consume.on("rattletrap", 350, this::consume);
    registry.require(BattleUnitEvents.class).spawn.on("rattletrap", this::spawn);
    registry.require(BattleControllerEvents.class).ended.on("rattletrap", this::ended);
    registry.require(BattleHitEvents.class).observed.on("rattletrap", this::observed);
    registry.require(BattleParticleEvents.class).control.on("rattletrap", this::control);
    registry.require(BattleParticleEvents.class).destroy.on("rattletrap", this::destroy);
    registry.require(BattleParticleEvents.class).clipped.on("rattletrap", this::clipped);
    registry.require(BattleParticleEvents.class).advance.on("rattletrap", this::advanceParticle);
  }

  private static final String CG = "rattletrap_",
      CG_HOOK = CG + "hookshot",
      CG_COG = CG + "power_cogs",
      CG_AMBIENT = CG + "cog_ambient",
      CG_FLARE = CG + "rocket_flare",
      CG_LIGHT = CG_FLARE + "_illumination",
      CG_JET = CG + "jetpack",
      CG_BATTERY = CG + "battery_assault",
      CG_OVERCLOCK = CG + "overclocking";
  private final Map<Integer, Area> cogCharges = new HashMap<>(), clockCreeps = new HashMap<>();

  private record Latch(Cast cast, int handle, Point location, int from, Point origin, int mask) {}

  private final Map<Integer, Latch> latches = new HashMap<>();
  private int pullFrom = -1, pullEnd = -1;
  private static final int CG_BUMP = 1 << 22, CG_ARRIVAL = 1 << 23;
  private boolean clockRoster;

  private int hookContact(Log log, int actor) {
    if (!clockRoster
        || !CG_HOOK.equals(log.name())
        || !rules.enabled(CG_HOOK)
        || actor < 0
        || !"rattletrap".equals(game.heroName(actor))) return 0;
    if (pullEnd >= 0) return CG_ARRIVAL;
    return latches.containsKey(actor) ? CG_BUMP : 0;
  }

  private int clockVictim(Log log, int actor) {
    if (actor < 0 || !CG_HOOK.equals(log.name())) return 0;
    int victim = 0;
    for (Modifier m : tablesIn.pendingMods)
      if ("modifier_stunned".equals(m.name())
          && input.slot(m.caster()) == actor
          && input.slot(m.parent()) < 0
          && input.sameSource(log.target(), input.entity(m.parent()))
          && CG_HOOK.equals(input.spell(input.entity(m.ability())))) {
        if (victim != 0 && victim != m.parent()) return 0;
        victim = m.parent();
      }
    return victim;
  }

  private boolean overclocked(int h) {
    for (Modifier m : tablesIn.modifiers.values())
      if (m.caster() == h && m.parent() == h && m.name().equals("modifier_" + CG_OVERCLOCK))
        return true;
    return false;
  }

  // The toggle tracker lasts for the full six seconds, even while grounded.
  // Follow only the actual flight modifier, including later re-enables.
  private boolean clockModifier(Modifier m, int target) throws IOException {
    boolean stun = m.name().equals("modifier_stunned");
    if (!stun && !m.name().startsWith("modifier_rattletrap_")) return false;
    int actor = input.slot(m.caster());
    if (actor < 0 || !"rattletrap".equals(game.heroName(actor)) || m.isAura()) return false;
    String k =
        switch (m.name()) {
          case "modifier_" + CG_JET -> CG_JET;
          case "modifier_" + CG_BATTERY -> CG_BATTERY;
          case "modifier_" + CG_OVERCLOCK, "modifier_rattletrap_overheated" -> CG_OVERCLOCK;
          case "modifier_rattletrap_cog_push" -> CG_COG;
          case "modifier_stunned" -> CG_HOOK;
          case "modifier_" + CG_FLARE + "_slow" -> CG_FLARE;
          default -> null;
        };
    if (k == null || !rules.enabled(k) || !k.equals(input.spell(input.entity(m.ability()))))
      return false;
    boolean push = k.equals(CG_COG);
    if (push || stun) {
      Cast c = castIndex.closest(k, m.caster(), m.ability(), push ? 10000 : 2000);
      Point at = position(input.entity(m.parent()));
      if (c != null && at != null) {
        if (target < 0) {
          Area area =
              areaRows.begin(
                  c,
                  m.parent(),
                  m.serial(),
                  input.now,
                  m.duration(),
                  at,
                  BattleRules.ENTITY | BattleRules.SPECIAL);
          area.bindingName = journal.key(input.definition(input.entity(m.parent())));
          clockCreeps.put(m.serial(), area);
        } else if (push)
          forceIndex.forced.put(
              m.serial(),
              new Motion(c, target, input.now, at, input.mask(input.entity(m.parent())), null));
      }
    } else if (!k.equals(CG_FLARE) && m.parent() != m.caster()) return false;
    if (target >= 0) {
      Cast c = castIndex.byAbility.get(m.ability());
      int start =
          c != null
                  && k.equals(c.key())
                  && target == actor
                  && !m.name().equals("modifier_rattletrap_overheated")
                  && Math.abs(input.now - c.time()) <= 70
              ? c.time()
              : input.now;
      Object[] row =
          a(
              start,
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
              input.mask(input.entity(m.parent())) & input.mask(input.entity(m.caster())));
      journal.add(journal.links, row);
      intervals.heroEffects.put(m.serial(), row);
    }
    return true;
  }

  private void hookImpact(int time, Cast c, int h, Point p, float radius, int proof)
      throws IOException {
    if (p == null) return;
    int flags = BattleRules.INSTANT | BattleRules.SPECIAL | proof;
    Object[] row =
        a(
            time,
            time,
            c.id(),
            h,
            p.x(),
            p.y(),
            radius,
            0,
            input.mask(input.entity(h)),
            flags,
            time,
            List.of(),
            List.of(),
            0,
            time,
            0,
            0,
            0,
            time,
            -1,
            0,
            radius,
            input.now,
            input.now,
            -1);
    if (good(h)) {
      int binding = journal.key(input.definition(input.entity(h)));
      if (binding >= 0) {
        row = Arrays.copyOf(row, 26);
        row[25] = binding;
      }
    }
    journal.add(journal.regions, row);
  }

  // CP1 is initially a world-space launch vector. Rebinding it to the
  // launcher signals a miss. Rebinding to another unit identifies the latch,
  // even if the friendly anchor receives no damage or stun.
  private void hookLatch(Particle p, int id) throws IOException {
    Shot launch = p.shot;
    Cast c = launch.cast;
    boolean miss = p.victim == c.source();
    int h = miss ? 0 : p.victim;
    Point anchor = miss ? launch.aim : p.axis;
    if (anchor == null) anchor = position(input.entity(h));
    int turn = !miss && pullFrom >= launch.from ? pullFrom : input.now;
    finishShot(launch, id, turn, false);
    Object[] flight = journal.flights.get(journal.flights.size() - 1);
    flight[4] = input.slot(h);
    flight[8] = h;
    p.shot = null;
    p.used = true;
    hookImpact(turn, c, h, anchor, 0, BattleRules.PARTICLE);
    if (miss || anchor == null) return;
    Point from = turn == launch.from ? launch.origin : position(input.entity(c.source()));
    if (pullFrom == turn && from != null)
      latches.put(
          c.slot(), new Latch(c, h, anchor, turn, from, input.mask(input.entity(c.source()))));
  }

  // The combat log also covers sub-packet pulls which never survive in the
  // active-modifier table. Arrival needs both a removal and sampled proximity.
  private void endLatch() throws IOException {
    for (var it = latches.values().iterator(); it.hasNext(); ) {
      Latch a = it.next();
      if (pullEnd < a.from && input.now - a.from < 2000) continue;
      it.remove();
      Cast c = a.cast;
      Entity caster = input.entity(c.source());
      Point at = position(caster);
      if (pullEnd < a.from || at == null || integer(n(caster, "m_iHealth"), 0) <= 0) continue;
      if (a.origin.distance(at) > 1)
        journal.add(
            journal.moves,
            a.from,
            pullEnd,
            c.id(),
            c.slot(),
            x(a.origin),
            y(a.origin),
            x(at),
            y(at),
            a.mask & input.mask(caster));
      Point anchor = position(input.entity(a.handle));
      if (at.distance(anchor == null ? a.location : anchor) <= 175)
        hookImpact(
            pullEnd,
            c,
            0,
            at,
            (overclocked(c.source()) ? 262.5f : 175) + traits.areaBonus(c),
            BattleRules.ENTITY | BattleRules.SIZE);
    }
    pullFrom = pullEnd = -1;
  }

  private void clockObjects() throws IOException {
    for (var it = clockCreeps.values().iterator(); it.hasNext(); ) {
      Area z = it.next();
      if (tablesIn.endedMods.contains(z.serial) || tablesIn.deleted.contains(z.parent)) {
        z.finish(input.now);
        it.remove();
      } else z.sample();
    }
    for (var pair : effects.particles.entrySet()) {
      Particle p = pair.getValue();
      int id = pair.getKey();
      if (p.used) continue;
      if (CG_AMBIENT.equals(p.name) && rules.enabled(CG_COG)) {
        Area z = areaRows.active.get(p.binding);
        if (z != null
            && z.cast.source() == p.caster
            && z.cast.key().equals(CG_COG)
            && z.center != null) {
          z.evidence |= BattleRules.PARTICLE | BattleRules.SPECIAL;
          z.waves.addAll(
              List.of(z.from, x(z.center), y(z.center), overclocked(p.caster) ? 115 : 185));
          cogCharges.put(id, z);
          p.used = true;
        }
        continue;
      }
      boolean hook = p.name.equals(CG_HOOK);
      if ((!hook && !p.name.equals(CG_FLARE)) || !rules.enabled(p.name)) continue;
      if (p.shot == null
          && p.origin != null
          && p.end != null
          && p.speed > 0
          && p.binding == p.caster) {
        Cast c = castIndex.closest(p.name, p.caster, 0, hook ? 120 : 470);
        if (c != null
            && c.slot() >= 0
            && "rattletrap".equals(game.heroName(c.slot()))
            && p.origin.distance(p.end) > 0)
          p.shot =
              new Shot(
                  c,
                  input.now - c.time() <= 70 ? c.time() : input.now,
                  p.origin,
                  p.end,
                  p.speed,
                  traits.radius(c));
      }
      if (p.shot == null) continue;
      if (hook && good(p.victim)) hookLatch(p, id);
      if (hook || !effects.endedParticles.contains(id)) continue;
      // Side rockets have separate CP0s, endpoints and death ticks.
      // CP0 of the illumination must agree with this particular CP1.
      for (Particle glow : effects.particles.values())
        if (!glow.used
            && glow.age == 0
            && CG_LIGHT.equals(glow.name)
            && glow.caster == p.caster
            && p.end.near(glow.origin)
            && glow.rx > 0
            && glow.rx < 30) {
          int ms = millis(glow.rx), r = p.shot.radius;
          journal.add(
              journal.regions,
              input.now,
              input.now + ms,
              p.shot.cast.id(),
              0,
              glow.origin.x(),
              glow.origin.y(),
              r,
              ms,
              0,
              BattleRules.PARTICLE | BattleRules.SPECIAL | BattleRules.SIZE,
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
              0,
              r,
              input.now,
              input.now + ms,
              -1);
          glow.used = true;
          break;
        }
    }
    endLatch();
    for (int id : effects.endedParticles) {
      Area z = cogCharges.remove(id);
      if (z != null && areaRows.active.get(z.parent) == z && z.lastMask >= 0)
        z.waves.addAll(List.of(input.now, z.lastX, z.lastY, 0));
    }
    cogCharges.values().removeIf(z -> areaRows.active.get(z.parent) != z);
  }

  private void reset() {
    pullFrom = pullEnd = -1;
    clockRoster = false;
    latches.clear();
    cogCharges.clear();
    clockCreeps.clear();
  }

  private void beforeLogs(int t) throws IOException {
    if (!clockRoster && t == game.startTick())
      clockRoster = game.heroNames().contains("rattletrap");
  }

  private void afterSampling(int tick) throws IOException {
    if (clockRoster) clockObjects();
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
    if (clockRoster
        && realActor
        && realTarget
        && "rattletrap".equals(actor)
        && actor.equals(target)
        && ("modifier_" + CG_HOOK).equals(k)) {
      if (type.equals("modifier_add")) pullFrom = input.logTime(e);
      if (type.equals("modifier_remove")) pullEnd = input.logTime(e);
    }
  }

  private boolean unitDamage(String k, boolean realActor) {
    return CG_HOOK.equals(k) && realActor && rules.enabled(k);
  }

  private boolean consume(Modifier m, int tick, int j) throws IOException {
    if (clockRoster && clockModifier(m, j)) return true;
    return false;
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
    int victim =
        target >= 0
            ? handle(game.hero(target))
            : CG_HOOK.equals(l.name())
                ? clockVictim(l, actor)
                : damageIn.additionalTarget(l, actor);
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
          l.flags() | (hookContact(l, actor)),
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
      if (i == 1 && (p.end == null || !p.name.equals(CG_HOOK))) {
        p.end = world(v.getX(), v.getY());
        p.endZ = v.getZ();
      }
      if (i == 2 && (CG_HOOK.equals(p.name) || CG_FLARE.equals(p.name))) p.speed = v.getX();
      if (i == 1 && CG_LIGHT.equals(p.name)) p.rx = v.getX();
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
      if (cp.getControlPoint() == 1 && CG_HOOK.equals(p.name) && cp.hasFallbackPosition()) {
        var fb = cp.getFallbackPosition();
        p.axis = world(fb.getX(), fb.getY());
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

  private void destroy(int id, Particle p) throws IOException {
    if (p.shot != null) finishShot(p.shot, id, input.now, false);
  }

  private void clipped(int id, Particle p) throws IOException {
    if (p.shot != null) finishShot(p.shot, id, input.now + 1, true);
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
    if (effects.endedParticles.contains(id)) {
      return true;
    }
    if (p.dirty) particleStart(id, p);
    p.dirty = false;
    if (p.shot != null) {
      if (input.now - p.shot.from > (CG_FLARE.equals(p.name) ? 15000 : 5000)) {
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
