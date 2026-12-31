package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;

/** Match-local evidence and event handlers for luna. */
final class HeroLunaEvents {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattlePositions actors;
  private final BattleCastIndex castIndex;
  private final BattleStatusInput tablesIn;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleParticles effects;
  private final BattleRegions areaRows;
  private final BattleIntervals intervals;

  static void install(BattleRegistry registry) {
    new HeroLunaEvents(registry);
  }

  private HeroLunaEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    actors = registry.require(BattlePositions.class);
    castIndex = registry.require(BattleCastIndex.class);
    tablesIn = registry.require(BattleStatusInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    effects = registry.require(BattleParticles.class);
    areaRows = registry.require(BattleRegions.class);
    intervals = registry.require(BattleIntervals.class);
    registry.require(BattleCycle.class).reset.on("luna", 0, this::reset);
    registry.require(BattleObjectEvents.class).afterModifiers.on("luna", 30, this::afterModifiers);
    registry
        .require(BattleCompletion.class)
        .openBeforeChannels
        .on("luna", 20, this::openBeforeChannels);
    registry.require(BattleModifierEvents.class).consume.on("luna", 120, this::consume);
    registry.require(BattleTableEvents.class).endAt.on("luna", this::endAt);
  }

  // Lucent Beam and Eclipse both log damage as luna_lucent_beam.
  // Keep the original key, distinguish the two with the particle's two
  // full handles and link the result to the real cast via hits[13].
  private static final String LUCENT = "luna_lucent_beam",
      LUNAR_ORBIT = "luna_lunar_orbit",
      ORBIT_FX = "luna_moon_glaive_shield",
      ECLIPSE = "luna_eclipse";
  private static final int ECLIPSE_OVERLAP = 1 << 27;
  private final Map<Integer, Area> lunaAreas = new LinkedHashMap<>();
  // During Pulverize CBodyComponent stores a local offset. The orbit
  // blades remain in world space. Fit a circle (an incomplete set need
  // not have its centroid on the caster) and check every blade against
  // the radius already measured before pickup.
  private final Map<Integer, int[]> orbitBlades = new HashMap<>();
  private int heldLuna = -1;
  private Point heldLunaPoint;

  private void rememberOrbit(Area z, Particle first) {
    if (input.slot("primal_beast") < 0) return;
    int[] blades = new int[5];
    int count = 0;
    for (Particle p : effects.particles.values())
      if (p.age == 0
          && p.caster == first.caster
          && p.owner == p.binding
          && good(p.owner)
          && ORBIT_FX.equals(p.name)
          && p.ry == first.ry
          && p.rz == first.rz) {
        if (count == blades.length) return;
        for (int i = 0; i < count; i++) if (blades[i] == p.owner) return;
        blades[count++] = p.owner;
      }
    if (count >= 4) orbitBlades.put(z.serial, Arrays.copyOf(blades, count));
  }

  private void heldOrbit(Area z, int[] blades) {
    Entity unit = input.entity(z.parent);
    int parent = integer(n(unit, "CBodyComponent.m_hParent"), 0), actor = input.slot(parent);
    if (actor < 0 || !"primal_beast".equals(game.heroName(actor)) || z.waves.isEmpty()) return;
    Entity beast = input.entity(parent);
    if (input.mask(unit) != 15 || input.mask(beast) != 15) return;
    Point host = position(beast);
    if (host == null) return;
    Point[] pts = new Point[blades.length];
    for (int i = 0; i < pts.length; i++)
      if ((pts[i] = position(input.entity(blades[i]))) == null) return;
    Point a = pts[0], b = pts[1], c = pts[2];
    double u = b.x() - a.x(),
        v = b.y() - a.y(),
        x = c.x() - a.x(),
        y = c.y() - a.y(),
        d = 2 * (u * y - v * x);
    if (Math.abs(d) < 1) return;
    double ab = u * u + v * v, ac = x * x + y * y;
    Point center =
        position((float) (a.x() + (ab * y - ac * v) / d), (float) (a.y() + (ac * u - ab * x) / d));
    if (center == null || center.distance(host) > 512) return;
    int radius = z.waves.get(z.waves.size() - 1) - z.radius;
    for (Point p : pts) if (Math.abs(p.distance(center) - radius) > 1) return;
    heldLuna = z.cast.slot();
    heldLunaPoint = center;
  }

  private boolean nativeLuna(Cast c) {
    return c != null
        && c.slot() >= 0
        && "luna".equals(game.heroName(c.slot()))
        && (c.flags() & (1 | 32)) == 0
        && rules.enabled(c.key());
  }

  private void lunaArea(Modifier m, int tick) {
    boolean orbit = m.name().equals("modifier_" + ORBIT_FX);
    Cast c = castIndex.byAbility.get(m.ability());
    if (!nativeLuna(c)
        || m.isAura()
        || m.serial() <= 0
        || c.tick() != tick
        || c.source() != m.caster()
        || !(orbit ? LUNAR_ORBIT : ECLIPSE).equals(c.key())) return;
    boolean scepter = (c.flags() & 2) != 0;
    for (Particle p : effects.particles.values()) {
      if (p.age != 0 || p.used || p.caster != c.source()) continue;
      int flags = BattleRules.ENTITY | BattleRules.PARTICLE | BattleRules.SIZE;
      Area z;
      if (orbit) {
        if (!ORBIT_FX.equals(p.name)
            || m.parent() != c.source()
            || c.origin() == null
            || !good(p.binding)
            || p.owner != p.binding
            || !(p.ry > 0 && p.ry <= 500)
            || m.duration() <= 0
            || millis(p.rz) != m.duration()) continue;
        z =
            areaRows.begin(
                c,
                m.parent(),
                m.serial(),
                c.time(),
                m.duration(),
                c.origin(),
                flags | BattleRules.FOLLOW);
        z.peer = p.binding;
        rememberOrbit(z, p);
        z.measured = p.ry;
      } else {
        if (!(ECLIPSE + "_cast").equals(p.name)
            || p.origin == null
            || !(p.rx > 0 && p.rx <= 2000)
            || c.level() < 1
            || c.level() > 3) continue;
        if (good(p.binding)) {
          if (m.parent() != p.binding || !scepter && m.parent() != c.source()) continue;
          flags |= BattleRules.FOLLOW;
        } else if (p.binding != 0 || !scepter || m.parent() != c.source()) continue;
        // This modifier has no announced duration. Estimate with
        // the 7.42 pulse count and the sampled packet cadence
        // (0.625/0.3125 s). Actual removal only clips the window.
        int normal = 1875 * (scepter ? c.level() : c.level() + 1);
        z = areaRows.begin(c, m.parent(), m.serial(), c.time(), normal, p.origin, flags);
        z.measured = p.rx;
      }
      z.radius = Math.round(z.measured);
      if ((z.evidence & BattleRules.FOLLOW) != 0) z.firstMask = input.mask(input.entity(z.parent));
      lunaAreas.put(m.serial(), z);
      p.used = true;
      return;
    }
  }

  private boolean lunaStun(Modifier m, int tick) {
    int actor = input.slot(m.caster()), target = input.slot(m.parent());
    if (m.isAura()
        || m.duration() <= 0
        || actor < 0
        || target < 0
        || !good(m.ability())
        || !rules.enabled(LUCENT)) return false;
    if ("luna".equals(game.heroName(actor)))
      return LUCENT.equals(input.spell(input.entity(m.ability())));
    if (!"luna".equals(game.heroName(target))) return false;
    // Counterspell can remove its temporary button before the packet
    // ends. Require the original cast and a beam with reversed handles.
    String skill = input.spell(input.entity(m.ability()));
    if (skill != null && !LUCENT.equals(skill)) return false;
    for (var it = castIndex.recent.descendingIterator(); it.hasNext(); ) {
      Cast c = it.next();
      if (c.tick() != tick) break;
      if (!LUCENT.equals(c.key())
          || !nativeLuna(c)
          || c.source() != m.parent()
          || c.target() != m.caster()) continue;
      for (Particle p : effects.particles.values())
        if (p.age == 0
            && LUCENT.equals(p.name)
            && p.caster == m.caster()
            && p.binding == m.caster()
            && p.victim == m.parent()) return true;
    }
    return false;
  }

  private void lunaHit(Object[] hit, int tick) {
    int actor = (int) hit[2], target = (int) hit[3], victim = (int) hit[8], time = (int) hit[0];
    if (actor < 0
        || target < 0
        || (int) hit[9] <= 0
        || ((int) hit[12] & (32 | 128)) != 0
        || input.slot(victim) != target) return;
    int source = handle(game.hero(actor));
    Particle beam = null, impact = null;
    boolean firstImpact = false;
    for (Particle p : effects.particles.values()) {
      if (p.age != 0 || p.used || p.caster != source || p.binding != source || p.victim != victim)
        continue;
      if (LUCENT.equals(p.name) && beam == null) beam = p;
      if ((ECLIPSE + "_impact").equals(p.name) && impact == null) {
        impact = p;
        firstImpact = beam == null;
      }
    }
    if (beam != null && !firstImpact)
      for (var it = castIndex.recent.descendingIterator(); it.hasNext(); ) {
        Cast c = it.next();
        if (c.tick() != tick) break;
        if (!LUCENT.equals(c.key()) || c.time() != time || !nativeLuna(c)) continue;
        // CP1 identifies each additional target of the level 25
        // talent. Reflections have the two original handles reversed.
        if (c.source() != source && !(c.source() == victim && c.target() == source)) continue;
        hit[13] = c.id();
        beam.used = true;
        return;
      }
    if (impact == null) return;
    Area match = null;
    for (Area z : lunaAreas.values()) {
      if (!ECLIPSE.equals(z.cast.key()) || z.cast.source() != source || z.from > time) continue;
      if (match != null) {
        // Refresher can leave two Eclipses in progress. The impact
        // particle identifies the victim and spell, but carries no
        // modifier serial. Preserve the unassigned cast reference.
        hit[12] = (int) hit[12] | ECLIPSE_OVERLAP;
        impact.used = true;
        return;
      }
      match = z;
    }
    if (match != null) {
      hit[13] = match.cast.id();
      impact.used = true;
      return;
    }
    // A same-packet death can leave no live modifier serial. The
    // launch and the first impact still prove that single hit.
    for (var it = castIndex.recent.descendingIterator(); it.hasNext(); ) {
      Cast c = it.next();
      if (c.tick() != tick) break;
      if (!ECLIPSE.equals(c.key()) || c.source() != source || c.time() != time || !nativeLuna(c))
        continue;
      for (Particle p : effects.particles.values())
        if (p.age == 0
            && p.caster == source
            && (ECLIPSE + "_cast").equals(p.name)
            && p.origin != null
            && p.rx > 0) {
          hit[13] = c.id();
          impact.used = true;
          return;
        }
    }
  }

  // Prophet's Pendulum pays old damage before reducing its balance,
  // then banks part of the incoming hit before that damage is logged.
  // Require the full drop/rise sequence on the same hero. A damage
  // threshold would discard real hits on a nearly dead target.
  static int releasedBeams(List<?> events, int tick, String target) {
    int bank = -1, low = -1, paid = 0;
    boolean incoming = false;
    for (int i = events.size() - 1; i >= 0; i--) {
      Object[] e = (Object[]) events.get(i);
      boolean current = (int) e[0] == tick;
      if (!current && (low < 0 || paid == 0)) break;
      if (!target.equals(e[4])) continue;
      if ("modifier_item_prophets_pendulum".equals(e[5])) {
        if (!"modifier_stack_event".equals(e[2]) || !(e[6] instanceof Number value)) break;
        int balance = value.intValue();
        if (low >= 0) return balance > low ? paid : 0;
        if (incoming && bank > balance) low = balance;
        bank = balance;
      } else if (current
          && "damage".equals(e[2])
          && LUCENT.equals(e[5])
          && "luna".equals(e[3])
          && e[6] instanceof Number amount
          && amount.intValue() > 0) {
        if (low >= 0) paid++;
        else {
          incoming = true;
          bank = -1;
        }
      }
    }
    return 0;
  }

  private boolean deferredBeam(int first, int i, int tick) {
    Object[] h = journal.hits.get(i);
    int source = (int) h[2], target = (int) h[3], prior = 0;
    if (source < 0 || target < 0 || !"luna".equals(game.heroName(source))) return false;
    for (int j = first; j < journal.hits.size(); j++) {
      Object[] other = journal.hits.get(j);
      if (j == i
          || !h[1].equals(other[1])
          || !h[2].equals(other[2])
          || !h[8].equals(other[8])
          || ((int) other[12] & (32 | 128)) != 0) continue;
      if (j > i) return releasedBeams(game.events(), tick, game.heroName(target)) > prior;
      prior++;
    }
    return false;
  }

  private void lunaPacket(int tick) throws IOException {
    Integer key = journal.names.get(LUCENT);
    if (key != null) {
      // Both beams can strike one target in the same millisecond.
      // Consume matching particles in combat-log order: the lethal
      // second hit may have a different amount.
      int first = journal.hits.size();
      while (first > 0 && (int) journal.hits.get(first - 1)[7] == tick) first--;
      for (int i = first; i < journal.hits.size(); i++) {
        Object[] h = journal.hits.get(i);
        if (key.equals(h[1]) && !deferredBeam(first, i, tick)) lunaHit(h, tick);
      }
    }
    for (var it = lunaAreas.values().iterator(); it.hasNext(); ) {
      Area z = it.next();
      boolean orbit = LUNAR_ORBIT.equals(z.cast.key());
      if (tablesIn.endedMods.contains(z.serial) || tablesIn.deleted.contains(z.parent)) {
        int end =
            statusTime(
                tick,
                input.slot(z.parent),
                z.cast.slot(),
                "modifier_" + (orbit ? ORBIT_FX : ECLIPSE),
                false,
                input.now);
        trimAfter(z.waves, 4, end - 1);
        trimAfter(z.changes, 4, end - 1);
        orbitBlades.remove(z.serial);
        z.finish(end);
        it.remove();
      } else if (orbit) {
        int[] blades = orbitBlades.get(z.serial);
        if (blades != null) heldOrbit(z, blades);
        // Sample one expanding blade up to its plateau. CP1.y is
        // collision size. Never duplicate the hero's full path.
        if (input.now - z.from > 1000) continue;
        Point hero = position(input.entity(z.parent)), blade = position(input.entity(z.peer));
        if (hero == null || blade == null) continue;
        int distance = Math.round(hero.distance(blade)), i = z.waves.size();
        int outer = z.radius + distance;
        if (distance <= 0 || distance > 350 || i > 0 && outer <= z.waves.get(i - 1)) continue;
        int t = Math.max(input.now, z.from);
        if (i > 0 && z.waves.get(i - 4) == t) z.waves.subList(i - 4, i).clear();
        else journal.point();
        z.waves.add(t);
        z.waves.add(blade.ix());
        z.waves.add(blade.iy());
        z.waves.add(outer);
      } else if ((z.evidence & BattleRules.FOLLOW) != 0 && input.slot(z.parent) < 0) {
        z.sample();
      }
    }
  }

  private void reset() {
    lunaAreas.clear();
    orbitBlades.clear();
    heldLuna = -1;
    heldLunaPoint = null;
  }

  private void afterModifiers(int tick) throws IOException {
    int previousHeld = heldLuna;
    heldLuna = -1;
    if (!lunaAreas.isEmpty()
        || !journal.hits.isEmpty() && (int) journal.hits.get(journal.hits.size() - 1)[7] == tick)
      lunaPacket(tick);
    if (heldLuna >= 0) actors.replace(heldLuna, heldLunaPoint);
    if (previousHeld != heldLuna) {
      if (previousHeld >= 0) actors.instantCuts.add(previousHeld);
      if (heldLuna >= 0) actors.instantCuts.add(heldLuna);
    }
  }

  private void openBeforeChannels() throws IOException {
    if (input.slot("luna") >= 0 && rules.enabled(LUCENT))
      journal.diagnostics.put("lunaEvidence", 1);
    for (Area z : lunaAreas.values()) {
      z.evidence |= BattleRules.CLIPPED;
      z.finish(input.now + 1);
    }
  }

  private boolean consume(Modifier m, int tick, int j) throws IOException {
    if (m.name().equals("modifier_" + ORBIT_FX) || m.name().equals("modifier_" + ECLIPSE))
      lunaArea(m, tick);
    if ("modifier_stunned".equals(m.name()) && lunaStun(m, tick)) {
      timedLink(m, input.slot(m.parent()), input.slot(m.caster()), LUCENT, tick);
      return true;
    }
    return false;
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
    intervals.register("luna", m);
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
}
