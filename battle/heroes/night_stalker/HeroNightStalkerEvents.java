package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;

/** Match-local evidence and event handlers for night_stalker. */
final class HeroNightStalkerEvents {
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
  private final BattleAttributes traits;

  static void install(BattleRegistry registry) {
    new HeroNightStalkerEvents(registry);
  }

  private HeroNightStalkerEvents(BattleRegistry registry) {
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
    traits = registry.require(BattleAttributes.class);
    registry.require(BattleCycle.class).reset.on("night_stalker", 0, this::reset);
    registry
        .require(BattleObjectEvents.class)
        .beforeStates
        .on("night_stalker", 100, this::beforeStates);
    registry
        .require(BattleObjectEvents.class)
        .afterParticles
        .on("night_stalker", 20, this::afterParticles);
    registry
        .require(BattleCompletion.class)
        .openAfterInnates
        .on("night_stalker", 20, this::openAfterInnates);
    registry
        .require(BattleCompletion.class)
        .beforeConnections
        .on("night_stalker", 20, this::beforeConnections);
    registry.require(BattleCompletion.class).diagnostic.on("night_stalker", 30, this::diagnostic);
    registry.require(BattleModifierEvents.class).consume.on("night_stalker", 400, this::consume);
    registry.require(BattleParticleEvents.class).advance.on("night_stalker", this::advanceParticle);
  }

  private static final String NIGHT_VOID = "night_stalker_void",
      NIGHT_FEAR = "night_stalker_crippling_fear",
      NIGHT_DARKNESS = "night_stalker_darkness",
      NIGHT_FEAR_AURA = "modifier_" + NIGHT_FEAR + "_aura",
      NIGHT_FEAR_SILENCE = "modifier_" + NIGHT_FEAR,
      NIGHT_DARKNESS_SELF = "modifier_" + NIGHT_DARKNESS;
  private static final String NIGHT_FEAR_RADIUS_TALENT =
      "special_bonus_unique_night_stalker_crippling_fear_radius";

  private record NightFearStart(Modifier mod, int time, Point center, int mask, int radius) {}

  private final Map<Integer, NightFearStart> nightFearStarts = new LinkedHashMap<>();
  private final Map<Integer, Area> nightFearAreas = new LinkedHashMap<>();
  private final Map<Integer, Integer> nightEndsOnDeath = new HashMap<>();
  private static final String NIGHT_FEAR_PARTICLE = "nightstalker_crippling_fear_aura",
      NIGHT_VOID_HIT = "nightstalker_void_hit";

  private record NightVoidHit(int time, int source, int target, Point position, int mask) {}

  private final ArrayDeque<NightVoidHit> nightVoidHits = new ArrayDeque<>();
  private final Map<Integer, Integer> nightVoidDone = new HashMap<>();

  private boolean nightStalker(int source) {
    int j = input.slot(source);
    return j >= 0 && "night_stalker".equals(game.heroName(j));
  }

  private void nightParticle(Particle p) {
    if (p.used
        || !NIGHT_VOID_HIT.equals(p.name)
        || !nightStalker(p.caster)
        || !rules.enabled(NIGHT_VOID)
        || !good(p.owner)) return;
    Entity target = input.entity(p.owner);
    Point at = position(target);
    if (at == null && p.binding == p.owner) at = p.origin;
    if (at == null) return;
    // The impact particle is dispatched before the successful cast log.
    // Save its full target handle and position even on a lethal hit.
    nightVoidHits.addLast(
        new NightVoidHit(
            p.created,
            p.caster,
            p.owner,
            at,
            input.mask(target) & input.mask(input.entity(p.caster))));
    p.used = true;
  }

  private void updateNightVoid() throws IOException {
    while (!nightVoidHits.isEmpty() && input.now - nightVoidHits.peekFirst().time > 250)
      nightVoidHits.removeFirst();
    if (nightVoidHits.isEmpty()) return;
    for (var it = castIndex.recent.descendingIterator(); it.hasNext(); ) {
      Cast c = it.next();
      if (input.now - c.time() > 250) break;
      if (!NIGHT_VOID.equals(c.key())
          || (c.flags() & 4) == 0
          || !nightStalker(c.source())
          || !good(c.target())
          || nightVoidDone.getOrDefault(c.source(), -1) >= c.id()) continue;
      NightVoidHit main = null;
      for (NightVoidHit h : nightVoidHits) {
        if (h.source != c.source() || h.target != c.target() || Math.abs(h.time - c.time()) > 100)
          continue;
        // The primary unit comes from the accepted cast. Never
        // substitute a surviving secondary hit when it dies.
        if (main != null && !h.position.near(main.position)) {
          main = null;
          break;
        }
        main = h;
      }
      if (main == null) continue;
      int time = main.time,
          proof =
              BattleRules.ENTITY
                  | BattleRules.PARTICLE
                  | BattleRules.SIZE
                  | BattleRules.SPECIAL
                  | BattleRules.INSTANT;
      journal.add(
          journal.regions,
          time,
          time,
          c.id(),
          main.target,
          main.position.x(),
          main.position.y(),
          400,
          0,
          main.mask,
          proof,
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
          400,
          time,
          time,
          -1);
      nightVoidDone.put(c.source(), c.id());
    }
  }

  private boolean nightModifier(Modifier m, int victim) throws IOException {
    boolean fearAura = NIGHT_FEAR_AURA.equals(m.name()),
        fearSilence = NIGHT_FEAR_SILENCE.equals(m.name());
    boolean darkness = NIGHT_DARKNESS_SELF.equals(m.name());
    String ability = input.spell(input.entity(m.ability()));
    boolean voidStun = "modifier_stunned".equals(m.name()) && NIGHT_VOID.equals(ability);
    if (!fearAura && !fearSilence && !darkness && !voidStun) return false;
    String spell = darkness ? NIGHT_DARKNESS : voidStun ? NIGHT_VOID : NIGHT_FEAR;
    if (!rules.enabled(spell)) return false;
    // Only the actual Night Stalker owns this specialization. The
    // spell's own source and full entity handles disambiguate other
    // silences, illusion copies, and same-name units.
    int source = input.slot(m.caster());
    if (source < 0 || !"night_stalker".equals(game.heroName(source))) return false;
    if (victim < 0
        || !spell.equals(ability)
        || ((fearAura || darkness) != (m.parent() == m.caster()))
        || endedUnit(m.parent())) return true;
    var parent = input.entity(m.parent());
    int vis = input.mask(parent);
    Object[] row =
        a(
            input.now,
            victim,
            journal.key(m.name()),
            source,
            m.aura(),
            m.serial(),
            m.parent(),
            m.caster(),
            journal.key(spell),
            -1,
            m.duration(),
            m.ability(),
            vis & (m.parent() == m.caster() ? vis : input.mask(input.entity(m.caster()))));
    journal.add(journal.links, row);
    intervals.heroEffects.put(m.serial(), row);
    nightEndsOnDeath.put(m.serial(), m.parent());
    if (fearAura) {
      Point at = position(parent);
      if (at != null) {
        int radius =
            350
                + HeroNightStalkerDefinition.INSTANCE.areaBonus(traits, m.caster())
                + (castIndex
                        .talents
                        .getOrDefault(m.caster(), Set.of())
                        .contains(NIGHT_FEAR_RADIUS_TALENT)
                    ? 75
                    : 0);
        float measured = 0;
        for (Particle p : effects.particles.values())
          if (p.age <= 2
              && NIGHT_FEAR_PARTICLE.equals(p.name)
              && p.owner == m.parent()
              && p.victim == m.parent()
              && p.width >= 350
              && p.width <= 1600) {
            if (measured != 0 && measured != p.width) {
              measured = 0;
              break;
            }
            measured = p.width;
          }
        if (measured > 0) {
          if (Math.round(measured) != radius) journal.note("nightFearRadiusDelta");
          radius = Math.round(measured);
        }
        nightFearStarts.put(m.serial(), new NightFearStart(m, input.now, at, vis, radius));
      }
    }
    return true;
  }

  private void updateNightModifiers() throws IOException {
    // ActiveModifiers can be sent before the cast's combat log. Keep
    // the original entity centre, radius and clock through this gap.
    for (var it = nightFearStarts.values().iterator(); it.hasNext(); ) {
      NightFearStart start = it.next();
      Modifier m = start.mod;
      if (tablesIn.endedMods.contains(m.serial())
          || endedUnit(m.parent())
          || input.now - start.time > 180) {
        it.remove();
        continue;
      }
      Cast c = castIndex.byAbility.get(m.ability());
      if (c == null
          || c.source() != m.parent()
          || !NIGHT_FEAR.equals(c.key())
          || Math.abs(start.time - c.time()) > 180) continue;
      Area area =
          areaRows.begin(
              c,
              m.parent(),
              m.serial(),
              start.time,
              m.duration(),
              start.center,
              BattleRules.ENTITY | BattleRules.SPECIAL | BattleRules.SIZE);
      area.radius = start.radius;
      area.firstMask = area.lastMask = start.mask;
      area.lastX = start.center.ix();
      area.lastY = start.center.iy();
      nightFearAreas.put(m.serial(), area);
      it.remove();
    }
    for (var it = nightEndsOnDeath.entrySet().iterator(); it.hasNext(); ) {
      var mark = it.next();
      if (tablesIn.endedMods.contains(mark.getKey()) || endedUnit(mark.getValue())) {
        Object[] row = intervals.heroEffects.remove(mark.getKey());
        if (row != null) row[9] = input.now;
        it.remove();
      }
    }
    for (var it = nightFearAreas.values().iterator(); it.hasNext(); ) {
      Area area = it.next();
      if (tablesIn.endedMods.contains(area.serial) || endedUnit(area.parent)) {
        area.finish(input.now);
        it.remove();
      } else area.sample();
    }
  }

  private void reset() {
    nightFearStarts.clear();
    nightFearAreas.clear();
    nightEndsOnDeath.clear();
    nightVoidHits.clear();
    nightVoidDone.clear();
  }

  private void beforeStates(int tick) throws IOException {
    updateNightModifiers();
  }

  private void afterParticles(int tick) throws IOException {
    updateNightVoid();
  }

  private void openAfterInnates() throws IOException {
    for (Area z : nightFearAreas.values()) {
      z.evidence |= BattleRules.CLIPPED;
      z.finish(input.now + 1);
    }
  }

  private void beforeConnections(Map<String, Object> out) throws IOException {
    for (int serial : nightEndsOnDeath.keySet()) {
      Object[] row = intervals.heroEffects.get(serial);
      if (row != null) row[9] = input.now + 1;
    }
  }

  private void diagnostic(Map<String, Object> audit) throws IOException {
    if (rules.enabled(NIGHT_VOID)
        && rules.enabled(NIGHT_FEAR)
        && rules.enabled(NIGHT_DARKNESS)
        && game.heroNames().contains("night_stalker")) audit.put("nightStalkerEvidence", 1);
  }

  private boolean consume(Modifier m, int tick, int j) throws IOException {
    return nightModifier(m, j);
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
    nightParticle(p);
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

  private boolean endedUnit(int h) {
    return tablesIn.deleted.contains(h) || integer(n(input.entity(h), "m_iHealth"), 0) <= 0;
  }
}
