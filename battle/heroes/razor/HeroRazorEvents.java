package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;

/** Match-local evidence and event handlers for razor. */
final class HeroRazorEvents {
  private static final class Data {
    int plasmaTurn;
  }

  private static Data data(Particle p) {
    return p.local(Data.class, Data::new);
  }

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
  private final BattleAttributes traits;

  static void install(BattleRegistry registry) {
    new HeroRazorEvents(registry);
  }

  private HeroRazorEvents(BattleRegistry registry) {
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
    traits = registry.require(BattleAttributes.class);
    registry.require(BattleCycle.class).reset.on("razor", 0, this::reset);
    registry.require(BattleObjectEvents.class).afterParticles.on("razor", 10, this::afterParticles);
    registry.require(BattleCompletion.class).origins.on("razor", 30, this::origins);
    registry.require(BattleModifierEvents.class).consume.on("razor", 290, this::consume);
    registry.require(BattleParticleEvents.class).advance.on("razor", this::advanceParticle);
    registry.require(BattleTableEvents.class).endAt.on("razor", this::endAt);
  }

  private static final String PLASMA = "razor_plasma_field",
      PLASMA_FX = "razor_plasmafield",
      PLASMA_TALENT = "special_bonus_unique_razor_plasmafield_second_ring",
      STATIC_LINK = "razor_static_link",
      RAZOR_EYE = "razor_eye_of_the_storm";

  // Both thinkers are created at cast time. Their particles are staggered
  // and end in the same packets as their respective thinkers. CP1 carries
  // speed, outer radius and direction (+1 outward, -1 inward).
  static int plasmaStart(int cast, int spawn, int particle, boolean talent) {
    int delay = particle - spawn;
    if (delay == 0 || talent && Math.abs(delay - 800) <= 70) return cast + delay;
    return -1;
  }

  private void plasmaField(Particle p, boolean ended) {
    if (p.age == 0) p.created = input.now;
    if (p.binding != p.caster
        || !good(p.caster)
        || !(p.rx > 0 && p.rx < 4000 && p.ry > 0 && p.ry < 4000)) return;
    if (p.rz == -1 && data(p).plasmaTurn == 0) {
      data(p).plasmaTurn = input.now;
      p.axis = position(input.entity(p.caster));
    }
    if (!ended || data(p).plasmaTurn <= p.created || data(p).plasmaTurn >= input.now) return;
    Area match = null;
    for (Area z : areaRows.active.values())
      if (z.cast.source() == p.caster
          && PLASMA.equals(z.cast.key())
          && (tablesIn.deleted.contains(z.parent)
              || integer(n(input.entity(z.parent), "m_iHealth"), 1) == 0)) {
        if (match != null) return;
        match = z;
      }
    if (match == null) return;
    int start =
        plasmaStart(
            match.cast.time(),
            match.packetStart,
            p.created,
            castIndex.talents.getOrDefault(p.caster, Set.of()).contains(PLASMA_TALENT));
    if (start < 0 || start >= data(p).plasmaTurn) return;
    match.activated = match.radiusAt = start;
    match.radius = Math.round(p.ry);
    match.measured = p.ry;
    match.evidence |= BattleRules.PARTICLE | BattleRules.SIZE | BattleRules.SPECIAL;
    match.waves.addAll(List.of(data(p).plasmaTurn, x(p.axis), y(p.axis), Math.round(p.rx)));
  }

  // Only the caster's drain modifier and the beam describe the live
  // connection. The damage modifiers can linger and the vision modifier
  // may disappear a packet later. CP1 is a full handle, even on illusions.
  private final Map<Integer, StaticLink> staticLinks = new LinkedHashMap<>();

  private final class StaticLink {
    final Cast cast;
    final int target, slot, serial, initial;
    int from, visibility;
    Point dest;

    StaticLink(Cast c, int target, int serial) {
      this.cast = c;
      this.target = target;
      this.slot = input.slot(target);
      this.serial = serial;
      from = c.time();
      initial =
          visibility =
              c.mask() & input.mask(input.entity(c.source())) & input.mask(input.entity(target));
      dest = position(input.entity(target));
    }

    void close(int end) throws IOException {
      if (slot >= 0 || dest != null)
        phase(
            from,
            end,
            cast.slot(),
            STATIC_LINK,
            target,
            slot,
            cast.origin(),
            dest,
            visibility,
            cast.time(),
            cast.id());
    }

    void sample() throws IOException {
      if (slot >= 0 || input.now <= from) return;
      Entity unit = input.entity(target);
      Point next = position(unit);
      int vis = initial & input.mask(unit);
      if (visibility == vis && Objects.equals(next, dest)) return;
      close(input.now);
      from = input.now;
      dest = next;
      visibility = vis;
    }
  }

  private void staticLink(int id, Particle p, int tick) {
    if (p.age != 0
        || p.caster != p.binding
        || !good(p.victim)
        || effects.endedParticles.contains(id)) return;
    Cast c = castIndex.closest(STATIC_LINK, p.caster, 0, 80);
    if (c == null || c.slot() < 0 || c.tick() != tick || good(c.target()) && c.target() != p.victim)
      return;
    for (Modifier m : tablesIn.pendingMods)
      if (("modifier_" + STATIC_LINK).equals(m.name())
          && m.parent() == p.caster
          && m.caster() == p.caster
          && (!good(c.ability()) || c.ability() == m.ability())) {
        staticLinks.put(id, new StaticLink(c, p.victim, m.serial()));
        return;
      }
  }

  private void sampleStaticLinks() throws IOException {
    for (var it = staticLinks.entrySet().iterator(); it.hasNext(); ) {
      var entry = it.next();
      StaticLink s = entry.getValue();
      if (effects.endedParticles.contains(entry.getKey())
          || tablesIn.endedMods.contains(s.serial)
          || endedUnit(s.cast.source())
          || endedUnit(s.target)) {
        s.close(input.now);
        it.remove();
      } else s.sample();
    }
  }

  private void reset() {
    staticLinks.clear();
  }

  private void afterParticles(int tick) throws IOException {
    if (!staticLinks.isEmpty()) sampleStaticLinks();
  }

  private void origins(Map<String, Object> out) throws IOException {
    for (StaticLink s : staticLinks.values()) s.close(input.now + 1);
  }

  private boolean consume(Modifier m, int tick, int j) throws IOException {
    if (j >= 0
        && m.parent() == m.caster()
        && ("modifier_" + RAZOR_EYE).equals(m.name())
        && RAZOR_EYE.equals(input.spell(input.entity(m.ability())))
        && rules.enabled(RAZOR_EYE)) {
      // Refresher can leave two independent serials on the same hero.
      timedLink(m, j, j, RAZOR_EYE, tick);
      return true;
    }
    return false;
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
    if (PLASMA_FX.equals(p.name) && rules.enabled(PLASMA)) {
      boolean ended = effects.endedParticles.contains(id);
      plasmaField(p, ended);
      if (ended || input.now - p.created > 4500) return true;
      else p.age++;
      return false;
    }
    if (STATIC_LINK.equals(p.name) && rules.enabled(STATIC_LINK)) staticLink(id, p, tick);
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
    intervals.register("razor", m);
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

  private boolean endedUnit(int h) {
    return tablesIn.deleted.contains(h) || integer(n(input.entity(h), "m_iHealth"), 0) <= 0;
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
