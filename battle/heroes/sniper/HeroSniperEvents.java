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

/** Match-local evidence and event handlers for sniper. */
final class HeroSniperEvents {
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
  private final BattleMarkers markers;
  private final BattleFlightIndex travel;
  private final BattleAttributes traits;
  private final BattleHitEvents damageIn;

  static void install(BattleRegistry registry) {
    new HeroSniperEvents(registry);
  }

  private HeroSniperEvents(BattleRegistry registry) {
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
    markers = registry.require(BattleMarkers.class);
    travel = registry.require(BattleFlightIndex.class);
    traits = registry.require(BattleAttributes.class);
    damageIn = registry.require(BattleHitEvents.class);
    registry.require(BattleCycle.class).reset.on("sniper", 0, this::reset);
    registry.require(BattleObjectEvents.class).beforeStates.on("sniper", 90, this::beforeStates);
    registry.require(BattleModifierEvents.class).consume.on("sniper", 210, this::consume);
    registry.require(BattleHitEvents.class).observed.on("sniper", this::observed);
    registry.require(BattleLinearEvents.class).attached.on("sniper", 0, this::attached);
    registry.require(BattleLinearEvents.class).resetPacket.on("sniper", 0, this::resetPacket);
    registry.require(BattleLinearEvents.class).open.on("sniper", this::open);
    registry.require(BattleLinearEvents.class).stop.on("sniper", this::stop);
    registry.require(BattleLinearEvents.class).clip.on("sniper", this::clip);
    registry.require(BattleParticleEvents.class).control.on("sniper", this::control);
    registry.require(BattleParticleEvents.class).advance.on("sniper", this::advanceParticle);
  }

  private static final String ASSASSINATE = "sniper_assassinate",
      GRENADE = "sniper_concussive_grenade",
      GRENADE_MODEL = "sniper_shard_concussive_grenade_model",
      GRENADE_SLOW = "modifier_" + GRENADE + "_slow";
  private static final long UNIT_DISARMED = 1L << 1;

  private record SniperTarget(
      Modifier mod, Cast cast, int slot, int start, int mask, Point origin, Area copy) {}

  private final Map<Integer, SniperTarget> sniperTargets = new LinkedHashMap<>();
  private final List<Particle> grenadeLaunches = new ArrayList<>();

  private boolean sniperModifier(Modifier m, int tick) throws IOException {
    int actor = input.slot(m.caster()), target = input.slot(m.parent());
    if (actor < 0 || m.isAura()) return false;
    if (("modifier_" + ASSASSINATE).equals(m.name())) {
      Entity button = input.entity(m.ability());
      if (!rules.enabled(ASSASSINATE)
          || !ASSASSINATE.equals(input.spell(button))
          || !Boolean.TRUE.equals(p(button, "m_bInAbilityPhase"))) return false;
      int aim = game.hasUpgrade(m.caster(), true) ? 500 : 2000;
      if (target < 0) {
        Entity unit = input.entity(m.parent());
        if (!meepoCopy(unit)) return false;
        Point origin = position(unit);
        if (origin == null) return true;
        // The cast is recorded only at release. Sample the actual
        // copy now and bind it only after a matching successful cast.
        Cast pending =
            new Cast(
                -1,
                input.now,
                tick,
                ASSASSINATE,
                actor,
                m.caster(),
                m.ability(),
                m.parent(),
                m.level(),
                0,
                0,
                null,
                0,
                null,
                null);
        Area copy =
            areaRows.begin(
                pending,
                m.parent(),
                m.serial(),
                input.now,
                aim,
                origin,
                BattleRules.ENTITY | BattleRules.SPECIAL);
        copy.bindingName = journal.key(m.name());
        sniperTargets.put(
            m.serial(),
            new SniperTarget(m, pending, target, input.now, input.mask(unit), copy.center, copy));
        return true;
      }
      // The lock can outlive the cast phase. Its advertised lifetime
      // includes travel and must not be used as the aim duration.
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
              journal.key(ASSASSINATE),
              -1,
              m.duration(),
              m.ability(),
              input.mask(input.entity(m.parent())),
              aim);
      journal.add(journal.links, row);
      intervals.heroEffects.put(m.serial(), row);
      return true;
    }
    boolean slow = GRENADE_SLOW.equals(m.name());
    if ((!slow && !"modifier_knockback".equals(m.name()))
        || !rules.enabled(GRENADE)
        || !GRENADE.equals(input.spell(input.entity(m.ability())))) return false;
    Cast c = castIndex.byAbility.get(m.ability());
    if (c == null
        || !GRENADE.equals(c.key())
        || c.source() != m.caster()
        || Math.abs(c.time() - input.now) > 1000) return true;
    Entity unit = input.entity(m.parent());
    Point origin = position(unit);
    if (origin == null || target < 0 && !meepoCopy(unit)) return true;
    if (slow && (m.parent() == m.caster() || !disarmed(unit))) return true;
    int start = c.tick() == tick ? c.time() : Math.max(c.time(), input.now);
    if (target >= 0)
      start = Math.max(c.time(), modifierTime(target, tick, m.name(), "modifier_add", start));
    Area copy = null;
    if (target < 0) {
      // Copies share a combat-log name. Keep their actual positions,
      // visibility and serials, never the selected hero's path.
      copy =
          areaRows.begin(
              c,
              m.parent(),
              m.serial(),
              start,
              m.duration(),
              origin,
              BattleRules.ENTITY | BattleRules.SPECIAL);
      copy.bindingName = journal.key(m.name());
    }
    sniperTargets.put(
        m.serial(), new SniperTarget(m, c, target, start, input.mask(unit), origin, copy));
    return true;
  }

  private static boolean disarmed(Entity unit) {
    Number flags = n(unit, "m_nUnitState64");
    return flags != null && (flags.longValue() & UNIT_DISARMED) != 0;
  }

  private void updateSniper(int tick) throws IOException {
    for (var it = sniperTargets.values().iterator(); it.hasNext(); ) {
      SniperTarget z = it.next();
      Modifier m = z.mod;
      Entity u = input.entity(m.parent());
      boolean slow = GRENADE_SLOW.equals(m.name());
      boolean ended = tablesIn.endedMods.contains(m.serial()) || !awake(u) || slow && !disarmed(u);
      if (z.copy != null && u != null) z.copy.sample();
      if (!ended && game.active()) continue;
      it.remove();
      int end = ended ? input.now : input.now + 1;
      if (z.slot >= 0 && tablesIn.endedMods.contains(m.serial()))
        end = modifierTime(z.slot, tick, m.name(), "modifier_remove", end);
      if (ASSASSINATE.equals(z.cast.key())) {
        Cast shot = castIndex.byAbility.get(m.ability());
        if (shot != null
            && ASSASSINATE.equals(shot.key())
            && shot.source() == m.caster()
            && shot.target() == m.parent()
            && shot.time() >= z.start
            && shot.time() < end) z.copy.finish(end, shot.id());
      } else if (z.copy != null) {
        if (!ended) z.copy.evidence |= BattleRules.CLIPPED;
        z.copy.finish(end);
      } else if (slow) {
        journal.add(
            journal.links,
            z.start,
            z.slot,
            journal.key(m.name()),
            z.cast.slot(),
            m.aura(),
            m.serial(),
            m.parent(),
            m.caster(),
            journal.key(GRENADE),
            end,
            m.duration(),
            m.ability(),
            z.mask,
            z.cast.id());
      } else {
        Point dest = position(u);
        if (tablesIn.endedMods.contains(m.serial())
            && z.slot == input.slot(m.parent())
            && end > z.start
            && dest != null
            && !z.origin.near(dest))
          journal.add(
              journal.moves,
              z.start,
              end,
              z.cast.id(),
              z.slot,
              x(z.origin),
              y(z.origin),
              x(dest),
              y(dest),
              z.mask & input.mask(u),
              -1,
              0,
              m.parent());
      }
    }
  }

  private void reset() {
    grenadeLandings.clear();
    sniperTargets.clear();
    grenadeLaunches.clear();
  }

  private void beforeStates(int tick) throws IOException {
    if (!sniperTargets.isEmpty()) updateSniper(tick);
  }

  private boolean consume(Modifier m, int tick, int j) throws IOException {
    if ((m.name().equals("modifier_" + ASSASSINATE)
            || m.name().equals(GRENADE_SLOW)
            || m.name().equals("modifier_knockback"))
        && sniperModifier(m, tick)) return true;
    return false;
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
          l.flags(),
          -1);
      if (BattleRules.direct(l.name())) {
        Tracking candidate = null;
        for (Tracking tr : travel.tracking.values()) {
          if (tr.name != id
              || tr.actor != actor
              || tr.launch.target() != victim
              || tr.pos.distance(p) > Math.max(275, tr.launch.speed() * .18)) continue;
          if (candidate != null) {
            candidate = null;
            break;
          }
          candidate = tr;
        }
        if (candidate != null) {
          candidate.impact = l.time();
          journal.hits.get(journal.hits.size() - 1)[13] = candidate.castId;
        }
      }
    }
  }

  private record GrenadeLanding(Cast cast, Point point, int radius) {}

  private final Map<Integer, GrenadeLanding> grenadeLandings = new HashMap<>();

  private boolean attached(Linear l) throws IOException {
    // A shard model and a native linear launch share CP0 and velocity.
    // CP5 fixes the ground endpoint independently of the terrain height.
    for (Particle p : grenadeLaunches)
      if (rules.enabled(GRENADE)
          && p.caster == l.source()
          && p.axis != null
          && p.origin != null
          && p.origin.near(l.origin())
          && Math.abs(p.rx - Math.hypot(l.vx(), l.vy())) < 1) {
        Cast c = castIndex.closest(GRENADE, l.source(), 0, 100);
        if (c == null
            || c.slot() < 0
            || Math.abs(c.time() - input.now) > 100
            || Math.abs(p.width - traits.radius(c)) >= 1
            || !markers.flashes.add(c.id())) return true;
        float len = p.origin.distance(p.axis);
        if (len < 1) return true;
        float scale = p.rx / len;
        travel.linearSources.put(l.id(), "sniper");
        travel.linear.put(
            l.id(),
            a(
                c.time(),
                0,
                journal.key(GRENADE),
                c.slot(),
                -1,
                2,
                c.id(),
                l.source(),
                0,
                l.id(),
                p.origin.x(),
                p.origin.y(),
                (p.axis.x() - p.origin.x()) * scale,
                (p.axis.y() - p.origin.y()) * scale,
                0,
                0,
                len,
                0,
                0,
                0));
        grenadeLandings.put(l.id(), new GrenadeLanding(c, p.axis, traits.radius(c)));
        return true;
      }
    return false;
  }

  private void resetPacket() {
    grenadeLaunches.clear();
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
    grenadeLandings.remove(l.id());
    travel.linearSources.put(l.id(), "sniper");
    if (travel.linear.put(l.id(), line) != null) journal.note("linearReuse");
  }

  private void stop(int h, Object[] row) throws IOException {
    GrenadeLanding landing = grenadeLandings.remove(h);
    if (row != null && landing != null && GRENADE.equals(landing.cast.key())) {
      int at = Math.max(landing.cast.time(), input.now);
      // The packet clock can be a tick ahead or behind the
      // damage clock. Keep this single impact on the hit frame.
      for (int i = journal.hits.size() - 1; i >= 0; i--) {
        Object[] hit = journal.hits.get(i);
        if ((int) hit[7] != game.previousTick()) break;
        if (hit[1].equals(row[2])
            && hit[2].equals(row[3])
            && Math.abs((int) hit[0] - input.now) <= 70) {
          at = Math.max(landing.cast.time(), (int) hit[0]);
          break;
        }
      }
      row[1] = at;
      journal.add(journal.flights, row);
      int flags =
          BattleRules.INSTANT | BattleRules.PARTICLE | BattleRules.SPECIAL | BattleRules.SIZE;
      journal.add(
          journal.regions,
          at,
          at,
          landing.cast.id(),
          0,
          landing.point.x(),
          landing.point.y(),
          landing.radius,
          0,
          0,
          flags,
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
          landing.radius,
          landing.radius,
          input.now,
          input.now,
          landing.cast.clickError(landing.point));
    } else if (row != null && (int) row[0] <= input.now) {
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
      }
      if (i == 1) {
        p.end = world(v.getX(), v.getY());
        p.endZ = v.getZ();
      }
      if (i == 3) p.axis = world(v.getX(), v.getY());
      if (i == 2 && GRENADE_MODEL.equals(p.name)) p.width = v.getY();
      if (i == 5 && GRENADE_MODEL.equals(p.name)) {
        p.axis = world(v.getX(), v.getY());
        grenadeLaunches.add(p);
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

  private void particleStart(int id, Particle p) throws IOException {
    if (p.name.equals("sniper_shrapnel_launch")
        && p.end != null
        && rules.enabled("sniper_shrapnel")) {
      Cast c = castIndex.closest("sniper_shrapnel", p.caster, 0, 150);
      // Queued casts can outlive their order. A launch whose CP0
      // actually binds to this caster and whose thinker was just
      // created still has a measured destination. Activation CP0
      // independently confirms it later, never backdating a radius.
      if (c != null && good(p.caster) && (p.binding == c.source() || confirmedPoint(c, p.end))) {
        Area z = null;
        for (Area a : areaRows.active.values())
          if (a.cast == c && a.center == null && Math.abs(a.from - input.now) <= 70) {
            if (z != null) {
              journal.note("ambiguousLaunch");
              return;
            }
            z = a;
          }
        if (z == null) return;
        z.center = p.end;
        z.observed = Math.max(c.time(), input.now);
        z.evidence |= BattleRules.PARTICLE | BattleRules.LAUNCH;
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
      if (p.name.equals("sniper_shrapnel")
          && (z.radius > 0 || Math.abs(z.activated - input.now) > 167)) continue;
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
        if (p.name.equals("sniper_shrapnel") && rules.enabled(p.name)) {
          // Several charges can overlap at exactly the same point.
          // Match only a unique pending activation in the delay window.
          boolean a = Math.abs(chosen.activated - input.now) < 100 && chosen.radius == 0;
          boolean b = Math.abs(z.activated - input.now) < 100 && z.radius == 0;
          if (a != b) {
            if (b) chosen = z;
            continue;
          }
        }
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
    if (p.name.equals("sniper_shrapnel") && rules.enabled(z.cast.key())) {
      z.activated = input.now;
      z.evidence |= BattleRules.SPECIAL;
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

  private boolean meepoCopy(Entity unit) {
    int owner = input.ownerSlot(unit);
    return owner >= 0
        && "meepo".equals(game.heroName(owner))
        && "meepo".equals(game.unitName(unit))
        && Boolean.TRUE.equals(p(unit, "m_bIsClone"))
        && Boolean.FALSE.equals(p(unit, "m_bIsIllusion"));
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
