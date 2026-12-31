package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;

/** Match-local evidence and event handlers for ember_spirit. */
final class HeroEmberSpiritEvents {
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
  private final BattleCopyIndex copyRows;
  private final BattleRegions areaRows;
  private final BattleIntervals intervals;
  private final BattleMarkers markers;
  private final BattleAttributes traits;
  private final BattleParticleEvents particlesIn;

  static void install(BattleRegistry registry) {
    new HeroEmberSpiritEvents(registry);
  }

  private HeroEmberSpiritEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    actors = registry.require(BattlePositions.class);
    commands = registry.require(BattleCommands.class);
    castIndex = registry.require(BattleCastIndex.class);
    tablesIn = registry.require(BattleStatusInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    effects = registry.require(BattleParticles.class);
    copyRows = registry.require(BattleCopyIndex.class);
    areaRows = registry.require(BattleRegions.class);
    intervals = registry.require(BattleIntervals.class);
    markers = registry.require(BattleMarkers.class);
    traits = registry.require(BattleAttributes.class);
    particlesIn = registry.require(BattleParticleEvents.class);
    registry.require(BattleCycle.class).beforeLogs.on("ember_spirit", 30, this::beforeLogs);
    registry.require(BattleCycle.class).afterLogs.on("ember_spirit", 20, this::afterLogs);
    registry.require(BattleCompletion.class).origins.on("ember_spirit", 10, this::origins);
    registry
        .require(BattleLogEvents.class)
        .combat
        .on("ember_spirit", 0, this::combat, "modifier_add", "modifier_remove", "damage");
    registry.require(BattleUnitEvents.class).spawn.on("ember_spirit", this::spawn);
    registry.require(BattleCopyEvents.class).phaseEnd.on("ember_spirit", this::phaseEnd);
    registry.require(BattleParticleEvents.class).pulse.on("ember_spirit", this::pulse);
    registry.require(BattleParticleEvents.class).advance.on("ember_spirit", this::advanceParticle);
  }

  private static final String EMBER = "ember_spirit",
      FIST = EMBER + "_sleight_of_fist",
      CHAINS = EMBER + "_searing_chains",
      GUARD = EMBER + "_flame_guard",
      FIRE = EMBER + "_fire_remnant",
      DASH = EMBER + "_activate_fire_remnant";
  private int ember = -1, attackAt = -1;
  private final List<Object[]> remnants = new ArrayList<>();
  private final Map<Integer, Remnant> burning = new LinkedHashMap<>();
  private Sleight fist;
  private Modifier dash;
  private int dashStart;
  private Point dashOrigin;

  private final class Remnant {
    final Modifier m;
    final int from, source;
    final List<Integer> track = new ArrayList<>();
    Point last;
    int vis = -1;

    Remnant(Modifier m, int tick) {
      this.m = m;
      Cast c = castIndex.closest(FIRE, m.caster(), m.ability(), 80);
      source = c != null && c.tick() == tick ? 1 : !awake(input.entity(m.caster())) ? 2 : 0;
      from = source == 1 ? c.time() : eventTime("modifier_add", "modifier_" + FIRE + "_timer");
    }

    void sample() throws IOException {
      Entity unit = input.entity(m.parent());
      Point p = position(unit);
      if (p == null || last != null && last.near(p) && input.mask(unit) == vis) return;
      int time = last == null ? from : Math.max(input.now, from);
      if (!track.isEmpty() && track.get(track.size() - 4) == time)
        track.subList(track.size() - 4, track.size()).clear();
      journal.point();
      last = p;
      vis = input.mask(unit);
      track.add(time);
      track.add(x(p));
      track.add(y(p));
      track.add(vis);
    }

    void close(int end, Point hero, boolean activating) throws IOException {
      trimAfter(track, 4, end - 1);
      if (track.isEmpty() || end <= from) return;
      // One thinker per visit. The three hero timer entries may all
      // disappear at the last stop. Natural expiry is independent.
      boolean consumed =
          activating
              && hero != null
              && last.distance(hero) < 360
              && end - from < m.duration()
              && tablesIn.endedMods.contains(m.serial());
      journal.add(
          remnants,
          from,
          end,
          ember,
          m.parent(),
          m.serial(),
          m.duration(),
          source,
          consumed ? 1 : 0,
          track);
    }
  }

  // Each step is a held packet position. The combat log clock may be one
  // tick earlier than the entity update, including an in-flight cast.
  private final class Sleight {
    final Modifier m;
    final int from;
    final Point origin;
    Point point, prior;
    int at, tick, vis;

    Sleight(Modifier m) {
      this.m = m;
      from = eventTime("modifier_add", m.name());
      origin = actors.previous[ember];
    }

    void step(int t, int packet, Point pos, int mask) throws IOException {
      if (pos == null
          || t < from
          || point != null && point.ix() == pos.ix() && point.iy() == pos.iy() && vis == mask)
        return;
      if (point != null) flush(t);
      prior = point == null ? origin : point;
      point = pos;
      at = t;
      tick = packet;
      vis = mask;
    }

    void flush(int stop) throws IOException {
      if (point != null)
        phase(at, stop, ember, FIST, m.parent(), ember, point, prior, vis, tick, 1);
    }

    void close(int end, Point dest) throws IOException {
      flush(end);
      phase(
          from,
          end,
          ember,
          FIST,
          m.parent(),
          ember,
          origin,
          dest,
          input.mask(input.entity(m.parent())),
          0,
          0);
    }
  }

  private void emberTick(int tick) throws IOException {
    Entity hero = game.hero(ember);
    Point pos = position(hero);
    int h = handle(hero);
    Cast chain = castIndex.closest(CHAINS, h, 0, 80);
    if (chain != null && chain.tick() != tick) chain = null;
    boolean ending = dash != null && (tablesIn.endedMods.contains(dash.serial()) || !awake(hero));
    if (fist != null && (tablesIn.endedMods.contains(fist.m.serial()) || !awake(hero))) {
      int end = eventTime("modifier_remove", fist.m.name());
      // One packet can include a cast strictly before the return.
      // Preserve that cast's observed position for the last substep.
      if (chain != null && chain.time() < end && chain.time() >= fist.at)
        fist.step(chain.time(), tick, pos, input.mask(hero));
      fist.close(end, awake(hero) ? pos : null);
      if (awake(hero)) actors.paths[ember].at(end, pos, input.mask(hero), true);
      fist = null;
      actors.instantCuts.add(ember);
    }
    for (Modifier m : tablesIn.pendingMods) {
      if (m.caster() != h || tablesIn.endedMods.contains(m.serial())) continue;
      if (m.name().equals("modifier_" + FIRE + "_thinker") && rules.enabled(FIRE))
        burning.put(m.serial(), new Remnant(m, tick));
      if (m.name().equals("modifier_" + CHAINS)
          && chain != null
          && chain.ability() == m.ability()) {
        Entity victim = input.entity(m.parent());
        Point dest = position(victim);
        if (pos != null && dest != null)
          phase(
              chain.time(),
              chain.time() + 1,
              ember,
              CHAINS,
              m.parent(),
              input.slot(m.parent()),
              pos,
              dest,
              input.mask(hero) & input.mask(victim),
              m.duration(),
              0);
      }
      if (m.parent() != h) continue;
      if (m.name().equals("modifier_" + GUARD)) beginPhase(m, ember, GUARD, 0);
      if (m.name().equals("modifier_" + FIST + "_caster") && rules.enabled(FIST)) {
        fist = new Sleight(m);
        actors.instantCuts.add(ember);
      }
      if (m.name().equals("modifier_" + FIRE) && rules.enabled(DASH)) {
        dash = m;
        dashOrigin = actors.previous[ember];
        dashStart = eventTime("modifier_add", m.name());
      }
    }
    if (fist != null) {
      int at = input.now;
      if (attackAt >= 0 && Math.abs(attackAt - input.now) <= 70) at = attackAt;
      for (Iterator<Cast> it = castIndex.recent.descendingIterator(); it.hasNext(); ) {
        Cast c = it.next();
        if (c.tick() != tick) break;
        if (c.source() == h && c.time() >= fist.from) at = Math.min(at, c.time());
      }
      fist.step(
          fist.point == null ? fist.from : Math.max(at, fist.from), tick, pos, input.mask(hero));
      for (Particle p : effects.particles.values())
        if (p.age == 0
            && "ember_spirit_sleightoffist_tgt".equals(p.name)
            && p.origin != null
            && good(p.binding)
            && attackAt >= fist.from) {
          Entity target = input.entity(p.binding);
          int j = input.slot(p.binding);
          int kind =
              j >= 0
                  ? 2
                  : target != null && good(integer(n(target, "m_hReplicatingOtherHeroModel"), 0))
                      ? 3
                      : target != null && name(target).contains("Creep_Lane")
                          ? 4
                          : integer(n(target, "m_iTeamNum"), 0) == 4 ? 5 : 6;
          phase(
              attackAt,
              attackAt + 1,
              ember,
              FIST,
              p.binding,
              j,
              pos,
              p.origin,
              input.mask(hero) & input.mask(target),
              tick,
              kind);
        }
    }
    attackAt = -1;
    int finish = ending ? eventTime("modifier_remove", dash.name()) : input.now;
    for (var it = burning.values().iterator(); it.hasNext(); ) {
      Remnant r = it.next();
      if (tablesIn.endedMods.contains(r.m.serial()) || tablesIn.deleted.contains(r.m.parent())) {
        r.close(finish, pos, dash != null);
        it.remove();
      } else r.sample();
    }
    if (ending) {
      phase(dashStart, finish, ember, DASH, h, ember, dashOrigin, pos, input.mask(hero), 0, 0);
      actors.paths[ember].at(finish, pos, input.mask(hero), false);
      dash = null;
    }
  }

  private void beforeLogs(int t) throws IOException {
    if (t == game.startTick()) ember = input.slot(EMBER);
  }

  private void afterLogs(int t, boolean synthetic) throws IOException {
    if (ember >= 0) {
      emberTick(t);
      if (dash != null)
        actors.paths[ember].at(
            input.now, position(game.hero(ember)), input.mask(game.hero(ember)), false);
    }
  }

  private void origins(Map<String, Object> out) throws IOException {
    if (fist != null) fist.close(input.now + 1, null);
    for (Remnant r : burning.values()) r.close(input.now + 1, null, false);
    if (!remnants.isEmpty()) out.put("remnants", remnants);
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
        && EMBER.equals(actor)
        && type.equals("damage")
        && FIST.equals(k)) attackAt = input.logTime(e);
    if (game.active()
        && realActor
        && realTarget
        && k != null
        && "ember_spirit".equals(actor)
        && (type.equals("modifier_add") || type.equals("modifier_remove")))
      intervals.stateTimes.put(type + k, input.logTime(e));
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

  private boolean phaseEnd(Object[] row, int end, boolean closing) throws IOException {
    Modifier m = (Modifier) row[3];
    Entity unit = input.entity(m.parent());
    if (!closing && !tablesIn.endedMods.contains(m.serial()) && awake(unit)) return false;
    int stop = closing ? end : eventTime("modifier_remove", m.name());
    phase(
        (int) row[0],
        stop,
        (int) row[1],
        (String) row[2],
        m.parent(),
        input.slot(m.parent()),
        (Point) row[4],
        position(unit),
        (int) row[5],
        m.duration(),
        (int) row[6]);
    return true;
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

  private void beginPhase(Modifier m, int actor, String skill, int detail) {
    Point p = position(input.entity(m.parent()));
    int from = eventTime("modifier_add", m.name());
    copyRows.livePhases.put(
        m.serial(), a(from, actor, skill, m, p, input.mask(input.entity(m.parent())), detail));
  }

  private int eventTime(String type, String name) {
    Integer time = intervals.stateTimes.get(type + name);
    return time != null && Math.abs(time - input.now) <= 70 ? time : input.now;
  }

  private void phase(
      int from,
      int end,
      int actor,
      String skill,
      int handle,
      int target,
      Point origin,
      Point dest,
      int vis,
      int normal,
      int detail)
      throws IOException {
    if (actor < 0 || from < 0 || end <= from || !rules.enabled(skill)) return;
    journal.add(
        markers.phases,
        from,
        end,
        actor,
        journal.key(skill),
        handle,
        target,
        x(origin),
        y(origin),
        x(dest),
        y(dest),
        vis,
        normal,
        detail);
  }
}
