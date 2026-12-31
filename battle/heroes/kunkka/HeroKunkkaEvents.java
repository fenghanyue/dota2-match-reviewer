package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;

/** Match-local evidence and event handlers for kunkka. */
final class HeroKunkkaEvents {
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
  private final BattleUnitEvents unitFilters;

  static void install(BattleRegistry registry) {
    new HeroKunkkaEvents(registry);
  }

  private HeroKunkkaEvents(BattleRegistry registry) {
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
    unitFilters = registry.require(BattleUnitEvents.class);
    registry.require(BattleCycle.class).reset.on("kunkka", 0, this::reset);
    registry.require(BattleObjectEvents.class).closed.on("kunkka", 0, this::closed);
    registry
        .require(BattleObjectEvents.class)
        .afterModifiers
        .on("kunkka", 40, this::afterModifiers);
    registry
        .require(BattleCompletion.class)
        .beforeConnections
        .on("kunkka", 40, this::beforeConnections);
    registry.require(BattleModifierEvents.class).consume.on("kunkka", 180, this::consume);
    registry.require(BattleModifierEvents.class).carrier.on("kunkka", this::carrier);
    registry.require(BattleModifierEvents.class).unit.on("kunkka", this::unit);
    registry.require(BattleControllerEvents.class).ended.on("kunkka", this::ended);
    registry.require(BattleLinearEvents.class).open.on("kunkka", this::open);
    registry.require(BattleLinearEvents.class).stop.on("kunkka", this::stop);
    registry.require(BattleLinearEvents.class).clip.on("kunkka", this::clip);
    registry.require(BattleParticleEvents.class).advance.on("kunkka", this::advanceParticle);
    registry.require(BattleTableEvents.class).endAt.on("kunkka", this::endAt);
  }

  private static final String TORRENT = "kunkka_torrent",
      MARK = "kunkka_x_marks_the_spot",
      TIDAL = "kunkka_tidal_wave";

  private int kunkkaBonus(Cast c) {
    return traits.areaBonus(c)
        + (castIndex
                .talents
                .getOrDefault(c.source(), Set.of())
                .contains("special_bonus_spell_aoe_75")
            ? 75
            : 0);
  }

  private final Map<Integer, Area> xMarks = new LinkedHashMap<>();

  private void kunkkaState(Modifier m, int j, int tick) throws IOException {
    String skill =
        switch (m.name()) {
          case "modifier_kunkka_torrent" -> TORRENT;
          case "modifier_kunkka_x_marks_the_spot" -> MARK;
          case "modifier_knockback" -> TIDAL;
          default -> null;
        };
    if (skill == null || j < 0 || m.isAura() || m.duration() <= 0 || !rules.enabled(skill)) return;
    Cast c = castIndex.byAbility.get(m.ability());
    if (c == null
        || c.slot() < 0
        || c.source() != m.caster()
        || !skill.equals(c.key())
        || !skill.equals(input.spell(input.entity(m.ability())))
        || input.now - c.time() > 4000) return;
    if (MARK.equals(skill) && (c.tick() != tick || c.target() != m.parent())) return;
    timedLink(m, j, c.slot(), skill, tick);
    Entity hero = game.hero(j);
    Point at = position(hero);
    if (TIDAL.equals(skill) && at != null) {
      // Disarm and motion are independent. Only the knockback serial
      // owns displacement, including when it is removed early.
      forceIndex.forced.put(m.serial(), new Motion(c, j, input.now, at, input.mask(hero), null));
    }
    if (!MARK.equals(skill)) return;
    // A moving target may have taken a step by the end of the packet.
    // The CP0 fallback in the X tether is the actual position marked.
    for (Particle p : effects.particles.values())
      if (p.age == 0
          && p.caster == m.caster()
          && p.binding == m.parent()
          && "kunkka_spell_x_spot".equals(p.name)
          && p.origin != null) {
        int start = (int) intervals.heroEffects.get(m.serial())[0];
        Area z =
            areaRows.begin(
                c,
                m.parent(),
                m.serial(),
                start,
                m.duration(),
                p.origin,
                BattleRules.ENTITY | BattleRules.PARTICLE | BattleRules.SPECIAL);
        z.firstMask = input.mask(hero);
        xMarks.put(m.serial(), z);
        break;
      }
  }

  private void closeMark(Area z, int end, int tick) throws IOException {
    z.finish(end);
    int j = input.slot(z.parent);
    if (j < 0
        || actors.previousHeroHandle[j] != z.parent
        || !actors.previousHeroAlive[j]
        || !awake(game.hero(j))) return;
    Point before = actors.previous[j], after = position(game.hero(j));
    if (before == null || after == null || before.near(after)) return;
    // The one-second return marker exists on actual returns, including
    // natural expiry. Dispel, death or a Return order alone is insufficient.
    for (Modifier marker : tablesIn.pendingMods)
      if (marker.parent() == z.parent
          && marker.caster() == z.cast.source()
          && marker.ability() == z.cast.ability()
          && "modifier_kunkka_x_marks_the_spot_marker".equals(marker.name())) {
        Cast button = castIndex.closest("kunkka_return", z.cast.source(), 0, 100);
        int manual = button != null && button.tick() == tick ? button.id() : -1;
        int vis = actors.previousHeroMask[j] & input.mask(game.hero(j));
        journal.add(
            journal.moves,
            end,
            end,
            z.cast.id(),
            j,
            before.ix(),
            before.iy(),
            after.ix(),
            after.iy(),
            vis,
            z.serial,
            manual);
        actors.paths[j].at(end, after, input.mask(game.hero(j)), true);
        actors.instantCuts.add(j);
        return;
      }
  }

  private void torrentSplash(Particle p) {
    if (p.origin == null) return;
    Area candidate = null;
    for (Area z : areaRows.active.values()) {
      if (!TORRENT.equals(z.cast.key())
          || z.cast.source() != p.caster
          || !p.origin.near(z.center)
          || Math.abs(input.now - z.from - 1600) > 150
          || (z.evidence & BattleRules.PARTICLE) != 0) continue;
      if (candidate != null) return;
      candidate = z;
    }
    if (candidate != null) {
      candidate.activated = input.now;
      candidate.residual = Math.round(p.origin.distance(candidate.center) * 1000);
      candidate.evidence |= BattleRules.PARTICLE;
      p.used = true;
    }
  }

  // The Aghanim's hull resource itself is called "...ship_cannons".
  // Each launch has its own marker; the cannonballs have none. Keep
  // the first hull alive to bind a second even after a refresh or steal.
  private record Ship(Cast cast, Point origin, Point end, int radius, int start) {}

  private final Map<Integer, Ship> ships = new HashMap<>();

  private void shipLaunch(Linear l, int tick) {
    boolean upgraded = "kunkka_ghost_ship_cannons".equals(l.resource());
    if (!upgraded && !"kunkka_ghost_ship".equals(l.resource())) return;
    double speed = Math.hypot(l.vx(), l.vy());
    if (Math.abs(speed - 650) > 1
        || Math.abs(l.distance() - 2000) > 1
        || l.ax() != 0
        || l.ay() != 0) return;
    Point end =
        position(
            (float) (l.origin().x() + l.distance() * l.vx() / speed),
            (float) (l.origin().y() + l.distance() * l.vy() / speed));
    if (end == null) return;
    Cast c = castIndex.closest("kunkka_ghostship", l.source(), 0, 100);
    if (c != null && (c.tick() != tick || ((c.flags() & 2) != 0) != upgraded)) c = null;
    if (upgraded)
      for (Ship prior : ships.values())
        if (prior.cast.source() == l.source()
            && (prior.cast.flags() & 2) != 0
            && Math.abs(input.now - prior.start - 2500) < 100
            && prior.origin.near(l.origin())
            && prior.end.near(end)) {
          if (c != null) return;
          c = prior.cast;
        }
    if (c == null || c.slot() < 0 || c.source() != l.source() || !good(c.ability())) return;
    for (Particle p : effects.particles.values())
      if (!p.used
          && p.age == 0
          && p.caster == c.source()
          && "kunkka_ghostship_marker".equals(p.name)
          && end.near(p.origin)
          && p.rx >= 450
          && p.rx < 2000
          && p.rx == p.ry
          && p.rx == p.rz
          && Math.abs(l.fowRadius() - p.rx) < 1) {
        ships.put(l.id(), new Ship(c, l.origin(), p.origin, Math.round(p.rx), input.now));
        p.used = true;
        return;
      }
  }

  private void shipImpact(Ship ship, int id) throws IOException {
    if (Math.abs(input.now - ship.start - 2000000d / 650) > 100) return;
    int flags = BattleRules.PARTICLE | BattleRules.SIZE | BattleRules.SPECIAL | BattleRules.INSTANT;
    journal.add(
        journal.regions,
        input.now,
        input.now,
        ship.cast.id(),
        id,
        ship.end.x(),
        ship.end.y(),
        ship.radius,
        0,
        0,
        flags,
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
        ship.radius,
        ship.radius,
        ship.start,
        input.now,
        -1);
  }

  private void reset() {
    ships.clear();
    xMarks.clear();
  }

  private void closed(int serial, Object[] link, int tick) throws IOException {
    Area mark = xMarks.remove(serial);
    if (mark != null) closeMark(mark, link == null ? input.now : (int) link[9], tick);
  }

  private void afterModifiers(int tick) throws IOException {
    for (Linear l : launchData.starts) {
      ships.remove(l.id());
      if (rules.enabled("kunkka_ghostship")) shipLaunch(l, tick);
    }
  }

  private void beforeConnections(Map<String, Object> out) throws IOException {
    for (Area z : xMarks.values()) {
      z.evidence |= BattleRules.CLIPPED;
      z.finish(input.now + 1);
    }
  }

  private boolean consume(Modifier m, int tick, int j) throws IOException {
    kunkkaState(m, input.slot(m.parent()), tick);
    return false;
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
    Area z = areaRows.begin(c, m.parent(), serial, start, m.duration(), position(parent), evidence);
    if (TORRENT.equals(c.key())
        && thinker
        && "modifier_kunkka_torrent_thinker".equals(m.name())
        && rules.enabled(TORRENT)
        && c.tick() == tick
        && c.radius() > 0) {
      z.radius = z.expected = c.radius() + kunkkaBonus(c);
      z.evidence |= BattleRules.SPECIAL | BattleRules.SIZE | BattleRules.WARNING;
      z.activated = Integer.MAX_VALUE; // wait for the splash at this thinker
    }
    areaRows.active.put(m.parent(), z);
  }

  private boolean ended(int serial, Motion m, int tick) throws IOException {
    boolean ended = tablesIn.endedMods.contains(serial);
    int end = input.now;
    if (!ended && input.now - m.start() < 6000) return false;
    Entity hero = game.hero(m.target());
    Point p = position(hero);
    if (TIDAL.equals(m.cast().key())
        && (p == null || !awake(hero) || input.now <= m.start() || m.from().distance(p) > 650))
      return true;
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

  private void open(Linear l) throws IOException {
    Ship ship = ships.get(l.id());
    Cast cast = ship != null ? ship.cast : lineCast(l);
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
    if (cast != null
        && TIDAL.equals(k)
        && cast.source() == l.source()
        && rules.enabled(k)
        && "kunkka_shard_tidal_wave".equals(l.resource())
        && Math.abs(l.distance() - 1800) < 1
        && Math.abs(Math.hypot(l.vx(), l.vy()) - 700) < 1) {
      int radius = 750 + kunkkaBonus(cast);
      if (Math.abs(radius - l.fowRadius()) < 1) line[18] = line[19] = radius;
    }
    travel.linearSources.put(l.id(), "kunkka");
    if (travel.linear.put(l.id(), line) != null) journal.note("linearReuse");
  }

  private void stop(int h, Object[] row) throws IOException {
    Ship ship = ships.remove(h);
    if (row != null && (int) row[0] <= input.now) {
      // A same-tick destroy still proves a launch. A zero length
      // interval must not invent visible travel or a hit.
      row[1] = input.now;
      journal.add(journal.flights, row);
      if (ship != null && ship.cast.id() == (int) row[6]) shipImpact(ship, h);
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
    if ("kunkka_ghostship".equals(k)) {
      Cast c = castIndex.closest(k, l.source(), 0, 5100);
      return c != null && (c.flags() & 2) != 0 ? c : null;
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

  private void particleStart(int id, Particle p) throws IOException {
    if ("kunkka_spell_torrent_splash".equals(p.name) && rules.enabled(TORRENT)) {
      torrentSplash(p);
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
    intervals.register("kunkka", m);
    return row;
  }

  private int endAt(Object[] link, Modifier exact, int tick) {
    return statusTime(tick, (int) link[1], (int) link[3], exact.name(), false, input.now);
  }

  private int statusTime(
      int tick, int target, int actor, String kind, boolean start, int fallback) {
    if (target < 0 || actor < 0) return fallback;
    if (!intervals.motionTimes.isEmpty()) {
      Integer t =
          intervals.motionTimes.get(
              new MotionStamp(game.heroName(actor), game.heroName(target), kind, start));
      if (t != null && t >= 0 && Math.abs(t - input.now) <= 80) return t;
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
