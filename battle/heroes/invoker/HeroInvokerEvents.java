package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.wire.shared.demo.proto.DemoUserMessages.CUserMsg_ParticleManager;

/** Match-local evidence and event handlers for invoker. */
final class HeroInvokerEvents {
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
  private final BattleFlightIndex travel;
  private final BattleMotionIndex forceIndex;
  private final BattleAttributes traits;
  private final BattleUnitEvents unitFilters;

  static void install(BattleRegistry registry) {
    new HeroInvokerEvents(registry);
  }

  private HeroInvokerEvents(BattleRegistry registry) {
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
    travel = registry.require(BattleFlightIndex.class);
    forceIndex = registry.require(BattleMotionIndex.class);
    traits = registry.require(BattleAttributes.class);
    unitFilters = registry.require(BattleUnitEvents.class);
    registry.require(BattleModifierEvents.class).consume.on("invoker", 450, this::consume);
    registry.require(BattleModifierEvents.class).move.on("invoker", this::move);
    registry.require(BattleModifierEvents.class).carrier.on("invoker", this::carrier);
    registry.require(BattleModifierEvents.class).unit.on("invoker", this::unit);
    registry.require(BattleUnitEvents.class).spawn.on("invoker", this::spawn);
    registry.require(BattleControllerEvents.class).ended.on("invoker", this::ended);
    registry.require(BattleLinearEvents.class).starting.on("invoker", 0, this::starting);
    registry.require(BattleLinearEvents.class).open.on("invoker", this::open);
    registry.require(BattleLinearEvents.class).stop.on("invoker", this::stop);
    registry.require(BattleLinearEvents.class).clip.on("invoker", this::clip);
    registry.require(BattleParticleEvents.class).control.on("invoker", this::control);
    registry.require(BattleParticleEvents.class).advance.on("invoker", this::advanceParticle);
  }

  private void glacier(Particle p, boolean marker) {
    // CP0 is a centre plus yaw (unit quaternion), CP1 is half-length,
    // lateral reach and remaining seconds. CP2.x is formation speed.
    if (p.origin == null
        || !good(p.caster)
        || !rules.enabled("invoker_ice_wall")
        || Math.abs(Math.hypot(p.ux, p.uy) - 1) > .001
        || p.speed != 600
        || !(p.rz > 0)) return;
    Point a = position(p.origin.x() - p.rx * p.ux, p.origin.y() - p.rx * p.uy);
    Point b = position(p.origin.x() + p.rx * p.ux, p.origin.y() + p.rx * p.uy);
    if (a == null || b == null) return;
    Area match = null;
    for (Area z : areaRows.active.values()) {
      if ((z.evidence & BattleRules.GLACIER) == 0
          || z.cast.source() != p.caster
          || Math.abs(input.now - z.from - (marker ? 0 : 1300)) > 100
          || Math.abs(input.now - z.from + millis(p.rz) - z.normal) > 100) continue;
      if (marker) {
        int bonus = traits.areaBonus(z.cast);
        if (z.center != null || 2 * p.rx != 1200 + bonus || p.ry != 150 + bonus) continue;
      } else if (z.center == null || !a.near(z.center) || !b.near(z.axisEnd) || z.radius != p.ry)
        continue;
      if (match != null) return;
      match = z;
    }
    if (match == null) return;
    if (marker) {
      match.center = a;
      match.axisEnd = b;
      match.observed = match.radiusAt = Math.max(match.from, input.now);
      match.measured = p.ry;
      match.expected = match.radius = 150 + traits.areaBonus(match.cast);
      match.evidence |=
          BattleRules.PARTICLE | BattleRules.VECTOR | BattleRules.SPECIAL | BattleRules.SIZE;
    } else match.activated = input.now;
    p.used = true;
  }

  private static final String METEOR = "invoker_chaos_meteor";

  private record MeteorDrop(int id, int caster, int from, Point point, int radius) {}

  private final List<MeteorDrop> meteorDrops = new ArrayList<>();

  private boolean invokerMeteor(int source) {
    int j = input.slot(source);
    return j >= 0 && "invoker".equals(game.heroName(j)) && rules.enabled(METEOR);
  }

  private int meteorRadius(int source) {
    // Valve 7.42 ability specials. CP1 contains the destination, not
    // its size. Sample AoE bonuses when the falling particle begins.
    int talent =
        castIndex
                .talents
                .getOrDefault(source, Set.of())
                .contains("special_bonus_unique_invoker_chaos_meteor_size")
            ? 25
            : 0;
    return 275 + talent + HeroInvokerDefinition.INSTANCE.areaBonus(traits, source);
  }

  private boolean consume(Modifier m, int tick, int j) throws IOException {
    if (j >= 0) {
      if (BattleProviders.displacement(m.name())
          && !m.isAura()
          && rules.enabled("invoker_deafening_blast")
          && "invoker_deafening_blast".equals(input.spell(input.entity(m.ability())))) {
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
                journal.key("invoker_deafening_blast"),
                -1,
                m.duration(),
                m.ability(),
                input.mask(input.entity(m.parent())) & input.mask(input.entity(m.caster())));
        journal.add(journal.links, row);
        intervals.heroEffects.put(m.serial(), row);
      }
    }
    return false;
  }

  private void move(Modifier m, int tick, int j, Cast c) throws IOException {
    if (c.source() != m.caster() || m.isAura() || !rules.enabled(c.key())) return;
    // A serial proves the victim entered this specific motion
    // controller. Never derive the push from direction or damage.
    boolean blast =
        "invoker_deafening_blast".equals(c.key())
            && c.source() != m.parent()
            && m.name().equals("modifier_invoker_deafening_blast_knockback")
            && input.now >= c.time()
            && input.now - c.time() <= 1500;
    Point startPos = actors.previous[j];
    if ((blast) && startPos != null) {
      Point origin = startPos, requested = null;
      forceIndex.forced.put(
          m.serial(),
          new Motion(
              c, j, Math.max(input.now, c.time()), origin, input.mask(game.hero(j)), requested));
    }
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
    boolean coldSnap =
        (m.name().equals("modifier_invoker_cold_snap")
                || m.name().equals("modifier_invoker_cold_snap_freeze"))
            && "invoker_cold_snap".equals(ability);
    boolean ghostWalk =
        m.name().equals("modifier_invoker_ghost_walk_self")
            && m.caster() == m.parent()
            && "invoker_ghost_walk".equals(ability);
    if (switched
        || coldSnap
        || ghostWalk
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
      if (coldSnap || ghostWalk) {
        row = Arrays.copyOf(row, 13);
        row[12] = input.mask(input.entity(m.parent())) & input.mask(input.entity(m.caster()));
      }
      journal.add(journal.links, row);
      intervals.heroEffects.put(m.serial(), row);
    }
  }

  private void unit(Modifier m, int tick, Cast c, Entity parent, String unit) throws IOException {
    if (c == null || c.source() != m.caster() || input.now - c.time() > 4500) return;
    if (c.key().equals("invoker_ice_wall")
        && rules.enabled(c.key())
        && (c.flags() & 2) != 0
        && m.name().equals("modifier_invoker_ice_wall_vectortarget_thinker")) {
      Area z =
          areaRows.begin(
              c,
              m.parent(),
              m.serial(),
              Math.max(c.time(), input.now),
              m.duration(),
              null,
              BattleRules.ENTITY | BattleRules.GLACIER | BattleRules.WARNING);
      z.activated = Integer.MAX_VALUE; // only the second particle confirms activation
      areaRows.active.putIfAbsent(m.parent(), z);
      return;
    }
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
    if (c.key().equals("invoker_ice_wall") && rules.enabled(c.key())) return;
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

  private void starting() throws IOException {
    meteorDrops.removeIf(q -> input.now - q.from > 1500);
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
    if ("invoker_deafening_blast".equals(k)) {
      // FOW radius is an independent corroboration, not itself
      // hit geometry. A different resource or payload keeps a thin trace.
      if (!l.resource().equals("invoker_deafening_blast")
          || !(Math.abs(l.fowRadius() - (225 + bonus)) <= 1)
          || !(Math.abs(l.distance() - (1000 + bonus)) <= 1)
          || !(Math.abs(Math.hypot(l.vx(), l.vy()) - 1100) <= 1)
          || !(Math.hypot(l.ax(), l.ay()) <= 1)) width = null;
    }
    int meteorSize = 0;
    if (METEOR.equals(k) && l.resource().equals(METEOR) && invokerMeteor(l.source())) {
      meteorSize = meteorRadius(l.source());
      MeteorDrop drop = null;
      for (MeteorDrop q : meteorDrops) {
        int dt = input.now - q.from;
        if (q.caster != l.source() || dt < 1100 || dt > 1500 || q.point.distance(l.origin()) > 1)
          continue;
        if (drop != null) {
          drop = null;
          break;
        }
        drop = q;
      }
      if (drop != null
          && cast != null
          && Math.abs(drop.from - cast.time()) <= 100
          && cast.source() == l.source()) {
        meteorDrops.remove(drop);
        meteorSize = drop.radius;
        int from = Math.max(drop.from, cast.time());
        // Reuse the terminal-region contract: show the warning
        // until radiusAt, then a short impact at that same point.
        Area ring =
            areaRows.begin(
                cast,
                0,
                drop.id,
                from,
                0,
                drop.point,
                BattleRules.PARTICLE
                    | BattleRules.SPECIAL
                    | BattleRules.WARNING
                    | BattleRules.TERMINAL);
        ring.radius = meteorSize;
        ring.activated = ring.radiusAt = input.now;
        ring.finish(input.now);
      }
    }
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
            width == null ? meteorSize : width.near() + bonus,
            width == null ? meteorSize : width.far() + bonus);
    travel.linearSources.put(l.id(), "invoker");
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
        if (cp.hasOrientation() && p.name.startsWith("invoker_glacierwall")) {
          var q = cp.getOrientation();
          p.ux = 1 - 2 * q.getZ() * q.getZ();
          p.uy = 2 * q.getZ() * q.getW();
        }
      }
      if (i == 2 && p.name.startsWith("invoker_glacierwall")) p.speed = v.getX();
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

  private void measuredAxis(int id, Particle p, String skill, Point end, int width, int length) {
    if (p.origin == null || end == null || !good(p.caster)) return;
    Cast c = castIndex.closest(skill, p.caster, 0, 750);
    if (c == null || !rules.enabled(c.key())) return;
    double measured = p.origin.distance(end);
    if (skill.equals("invoker_ice_wall")) {
      int bonus = traits.areaBonus(c);
      length += bonus;
      width += bonus;
    }
    int evidence = BattleRules.PARTICLE | BattleRules.SPECIAL | BattleRules.VECTOR;
    if (Math.abs(measured - length) > 1) return;
    Area z = areaRows.begin(c, 0, 0, Math.max(c.time(), input.now), 0, p.origin, evidence);
    z.axisEnd = end;
    z.radius = width;
    areaRows.particleAreas.put(id, z);
    p.used = true;
  }

  private void particleStart(int id, Particle p) throws IOException {
    if (p.name.equals("invoker_chaos_meteor_fly") && invokerMeteor(p.caster)) {
      // Each particle provides one landing point. Its CP0 is in
      // the air and unrelated to the place the meteor will land.
      if (p.end != null) {
        meteorDrops.add(new MeteorDrop(id, p.caster, input.now, p.end, meteorRadius(p.caster)));
        p.used = true;
      }
      return;
    }
    if (p.name.equals("invoker_glacierwall_marker") || p.name.equals("invoker_glacierwall")) {
      glacier(p, p.name.endsWith("_marker"));
      return;
    }
    if (p.name.equals("invoker_ice_wall")) {
      measuredAxis(id, p, "invoker_ice_wall", p.end, 105, 1200);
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
