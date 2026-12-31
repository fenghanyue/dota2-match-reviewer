package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.wire.dota.common.proto.DOTAModifiers.CDOTAModifierBuffTableEntry;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;
import skadistats.clarity.wire.shared.demo.proto.DemoUserMessages.CUserMsg_ParticleManager;

/** Match-local evidence and event handlers for mars. */
final class HeroMarsEvents {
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
  private final BattleMotionIndex forceIndex;
  private final BattleAttributes traits;

  static void install(BattleRegistry registry) {
    new HeroMarsEvents(registry);
  }

  private HeroMarsEvents(BattleRegistry registry) {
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
    forceIndex = registry.require(BattleMotionIndex.class);
    traits = registry.require(BattleAttributes.class);
    registry.require(BattleReleases.class).observe.on("mars", this::observe);
    registry.require(BattleCycle.class).reset.on("mars", 0, this::reset);
    registry.require(BattleObjectEvents.class).afterModifiers.on("mars", 50, this::afterModifiers);
    registry
        .require(BattleCompletion.class)
        .openBeforeChannels
        .on("mars", 10, this::openBeforeChannels);
    registry.require(BattleCompletion.class).diagnostic.on("mars", 10, this::diagnostic);
    registry
        .require(BattleLogEvents.class)
        .combat
        .on("mars", 0, this::combat, "modifier_add", "modifier_remove");
    registry.require(BattleTableEvents.class).ended.on("mars", this::ended);
    registry.require(BattleTableEvents.class).live.on("mars", this::live);
    registry.require(BattleModifierEvents.class).consume.on("mars", 280, this::consume);
    registry.require(BattleControllerEvents.class).displaced.on("mars", this::displaced);
    registry.require(BattleLinearEvents.class).started.on("mars", 0, this::started);
    registry.require(BattleLinearEvents.class).resetPacket.on("mars", 0, this::resetPacket);
    registry.require(BattleLinearEvents.class).open.on("mars", this::open);
    registry.require(BattleLinearEvents.class).stop.on("mars", this::stop);
    registry.require(BattleLinearEvents.class).clip.on("mars", this::clip);
    registry.require(BattleParticleEvents.class).control.on("mars", this::control);
    registry.require(BattleParticleEvents.class).advance.on("mars", this::advanceParticle);
    registry.require(BattleTableEvents.class).endAt.on("mars", this::endAt);
  }

  private static final String REBUKE = "mars_gods_rebuke",
      BASH = "mars_shield_bash",
      ARENA = "mars_arena_of_blood",
      ARENA_MOD = "modifier_" + ARENA,
      ARENA_PUSH = ARENA_MOD + "_spear",
      BULWARK = "mars_bulwark",
      SHIELD_UP = "modifier_" + BULWARK + "_active";

  private boolean nativeMars(Cast c) {
    return c != null
        && c.slot() >= 0
        && (c.flags() & 33) == 0
        && good(c.ability())
        && input.slot(c.source()) == c.slot()
        && "mars".equals(game.heroName(c.slot()))
        && rules.enabled(c.key());
  }

  // CP0 is the original swing, including its rotation. Body rotation after
  // the packet may already reflect the next order. CP1 includes AoE bonuses.
  private void rebuke(Cast c, Entity unit) throws IOException {
    if (!nativeMars(c) || c.level() < 1 || c.level() > 4) return;
    int expected = 475 + 25 * c.level() + traits.areaBonus(c);
    for (Particle p : effects.particles.values()) {
      if (p.age != 0
          || !BASH.equals(p.name)
          || p.owner != c.source()
          || p.origin == null
          || !(Math.abs(Math.hypot(p.ux, p.uy) - 1) < .01)
          || p.width != expected) continue;
      Point end = position(p.origin.x() + p.width * p.ux, p.origin.y() + p.width * p.uy);
      if (end == null) return;
      int proof =
          BattleRules.ENTITY
              | BattleRules.PARTICLE
              | BattleRules.SIZE
              | BattleRules.SPECIAL
              | BattleRules.INSTANT
              | BattleRules.VECTOR;
      journal.add(
          journal.regions,
          c.time(),
          c.time(),
          c.id(),
          c.source(),
          p.origin.x(),
          p.origin.y(),
          expected,
          0,
          c.mask() & input.mask(unit),
          proof,
          c.time(),
          List.of(),
          List.of(),
          BattleRules.CONE,
          c.time(),
          0,
          x(end),
          y(end),
          c.time(),
          -1,
          p.width,
          expected,
          input.now,
          input.now,
          c.clickError(end));
      return;
    }
  }

  // Arena's initial thinker also covers the formation period. The second
  // modifier on that same handle starts the wall, even for overlapping casts.
  private void formArena(int parent, int source, int ability, float created) {
    Area z = areaRows.active.get(parent);
    if (z == null
        || !ARENA.equals(z.cast.key())
        || z.cast.source() != source
        || z.cast.ability() != ability
        || !nativeMars(z.cast)) return;
    int at = millis(created - game.startTime());
    if (at < z.from || at > z.from + z.normal) return;
    z.activated = at;
    z.evidence |= BattleRules.SPECIAL | BattleRules.WARNING;
  }

  // CP0 of the wall attack lies on the actual ring. In a packet with
  // several victims use each hero's closest matching contact. A tied
  // angle cannot establish the point. Never choose the latest arena.
  private record WallStrike(Area area, Point point) {}

  // A damage barrier can absorb the entire strike. The real push
  // controller and its particle still identify the point on the ring.
  // A damage record for the same contact must not add a second point.
  private void wallContact(WallStrike wall, int at, int target) throws IOException {
    if (wall.point == null) return;
    List<Integer> contacts = wall.area.waves;
    int offset = contacts.size();
    while (offset >= 4 && contacts.get(offset - 4) > at) offset -= 4;
    for (int i = offset - 4; i >= 0 && contacts.get(i) == at; i -= 4)
      if (contacts.get(i + 3) == target) return;
    journal.point();
    contacts.addAll(offset, List.of(at, x(wall.point), y(wall.point), target));
  }

  private WallStrike wallStrike(int source, int ability, int aura, Point target) {
    if (target == null) return null;
    WallStrike match = null;
    for (Area z : areaRows.active.values()) {
      Cast c = z.cast;
      if (!ARENA.equals(c.key())
          || c.source() != source
          || good(ability) && c.ability() != ability
          || z.activated > input.now
          || !nativeMars(c)
          || z.center == null
          || z.radius <= 0) continue;
      Point tip = null;
      float best = Float.POSITIVE_INFINITY;
      for (Particle p : effects.particles.values()) {
        if (p.age != 0
            || !(ARENA + "_spear").equals(p.name)
            || p.origin == null
            || Math.abs(p.origin.distance(z.center) - z.radius) > 1) continue;
        float d = target.distance(p.origin);
        if (d < best) {
          tip = p.origin;
          best = d;
        } else if (d == best && tip != null && !tip.near(p.origin)) tip = null;
      }
      if (good(aura) && aura == z.parent) return new WallStrike(z, tip);
      if (!Float.isFinite(best)) continue;
      if (match != null) return null;
      match = new WallStrike(z, tip);
    }
    return match;
  }

  private boolean marsControl(Modifier m, int j, int tick) throws IOException {
    if (m.isAura()
        || !(SHIELD_UP.equals(m.name())
            || ARENA_PUSH.equals(m.name())
            || "modifier_knockback".equals(m.name()))) return false;
    if (SHIELD_UP.equals(m.name())) {
      if (m.parent() != m.caster()
          || !"mars".equals(game.heroName(j))
          || !BULWARK.equals(input.spell(input.entity(m.ability())))
          || !rules.enabled(BULWARK)) return false;
      Cast c = castIndex.byAbility.get(m.ability());
      int id =
          nativeMars(c) && c.tick() == tick && c.source() == m.caster() && BULWARK.equals(c.key())
              ? c.id()
              : -1;
      Object[] row = timedLink(m, j, j, BULWARK, tick, id);
      shieldsUp.add(new RaisedShield(row));
      return true;
    }
    Point start = null;
    Cast c;
    WallStrike wall = null;
    if (ARENA_PUSH.equals(m.name())) {
      wall = wallStrike(m.caster(), m.ability(), m.aura(), position(game.hero(j)));
      if (wall == null) return false;
      c = wall.area.cast;
    } else {
      c = castIndex.byAbility.get(m.ability());
      if (!nativeMars(c) || !REBUKE.equals(c.key()) || c.source() != m.caster() || c.tick() != tick)
        return false;
      for (Particle p : effects.particles.values())
        if (p.age == 0
            && p.caster == c.source()
            && p.binding == m.parent()
            && (BASH + "_crit").equals(p.name)
            && p.end != null) {
          start = p.end;
          break;
        }
    }
    if (Objects.equals(game.team(j), game.team(c.slot()))
        || !c.key().equals(input.spell(input.entity(m.ability())))) return false;
    displacement(m, c, j, tick, start, false);
    if (wall != null && intervals.timedMods.get(m.serial()) == m)
      wallContact(wall, (int) intervals.heroEffects.get(m.serial())[0], j);
    return true;
  }

  // Encode the actual yaw in thousandths of a degree. A single segment
  // covers movement in any direction while the hero keeps facing forward.
  private final List<RaisedShield> shieldsUp = new ArrayList<>();

  private final class RaisedShield {
    final Object[] link;
    int from, yaw = -1, vision;
    boolean sampled;
    Point origin;

    RaisedShield(Object[] link) {
      this.link = link;
      from = (int) link[0];
    }

    void close(int end) throws IOException {
      if (origin == null || yaw < 0 || from >= end) return;
      double rad = Math.toRadians(yaw / 1000.);
      Point axis =
          position(
              origin.x() + 1000 * (float) Math.cos(rad), origin.y() + 1000 * (float) Math.sin(rad));
      int j = (int) link[1];
      if (axis != null)
        phase(from, end, j, BULWARK, (int) link[6], j, origin, axis, vision, (int) link[5], yaw);
    }

    boolean sample(int tick) throws IOException {
      Entity hero = input.entity((int) link[6]);
      int end = (int) link[9];
      if (end < 0 && (!awake(hero) || tablesIn.deleted.contains((int) link[6]))) {
        // Death and removal can share a log time one tick past
        // the packet clock. A later serial deletion must not move it.
        int j = (int) link[1], serial = (int) link[5];
        link[9] = end = Math.max(from, statusTime(tick, j, j, SHIELD_UP, false, input.now));
        if (intervals.heroEffects.remove(serial, link)) intervals.remove(serial);
      }
      if (end >= 0 && origin != null) {
        close(end);
        return true;
      }
      Object value = hero == null ? null : ReplayFields.p(hero, "CBodyComponent.m_angRotation");
      int angle = -1;
      if (value instanceof skadistats.clarity.model.Vector v
          && v.getDimension() >= 2
          && Float.isFinite(v.getElement(1)))
        angle = Math.floorMod(Math.round(v.getElement(1) * 1000), 360000);
      if (yaw != angle || origin == null) {
        if (sampled) {
          close(input.now);
          from = Math.max(from, input.now);
        }
        yaw = angle;
        origin = position(hero);
        vision = input.mask(hero);
      }
      sampled = true;
      if (end < 0) return false;
      close(end);
      return true;
    }
  }

  private void marsPacket(int tick) throws IOException {
    // A toggle can begin and end inside a single packet, leaving no
    // ActiveModifiers entry. Require BOTH clocks and the actual cast.
    if (shieldsUp.isEmpty() && !intervals.motionTimes.isEmpty() && rules.enabled(BULWARK)) {
      Integer on = intervals.motionTimes.get(new MotionStamp("mars", "mars", SHIELD_UP, true));
      Integer off = intervals.motionTimes.get(new MotionStamp("mars", "mars", SHIELD_UP, false));
      if (on != null && off != null && on >= 0 && off > on && Math.abs(off - input.now) <= 80) {
        for (var it = castIndex.recent.descendingIterator(); it.hasNext(); ) {
          Cast c = it.next();
          if (c.tick() != tick) break;
          if (BULWARK.equals(c.key())
              && nativeMars(c)
              && c.time() == on
              && BULWARK.equals(input.spell(input.entity(c.ability())))) {
            Object[] row =
                a(
                    on,
                    c.slot(),
                    journal.key(SHIELD_UP),
                    c.slot(),
                    0,
                    0,
                    c.source(),
                    c.source(),
                    journal.key(BULWARK),
                    off,
                    off - on,
                    c.ability(),
                    c.mask() & input.mask(input.entity(c.source())),
                    c.id());
            journal.add(journal.links, row);
            shieldsUp.add(new RaisedShield(row));
            break;
          }
        }
      }
    }
    for (var it = shieldsUp.iterator(); it.hasNext(); ) if (it.next().sample(tick)) it.remove();
    for (int i = journal.hits.size() - 1; i >= 0; i--) {
      Object[] h = journal.hits.get(i);
      if ((int) h[7] != tick) break;
      boolean bash = h[1].equals(journal.names.get(REBUKE));
      if (!bash && !h[1].equals(journal.names.get(ARENA))) continue;
      int actor = (int) h[2], target = (int) h[3];
      if (actor < 0
          || target < 0
          || Objects.equals(game.team(actor), game.team(target))
          || (int) h[9] <= 0
          || !"mars".equals(game.heroName(actor))
          || input.slot((int) h[8]) != target) continue;
      int source = handle(game.hero(actor));
      if (bash) {
        for (var it = castIndex.recent.descendingIterator(); it.hasNext(); ) {
          Cast c = it.next();
          if (c.tick() != tick) break;
          if (REBUKE.equals(c.key()) && c.source() == source && nativeMars(c)) {
            h[13] = c.id();
            break;
          }
        }
      } else {
        WallStrike wall = wallStrike(source, 0, 0, position(game.hero(target)));
        if (wall == null) continue;
        h[13] = wall.area.cast.id();
        wallContact(wall, (int) h[0], target);
      }
    }
  }

  private static final String MARS_SPEAR = "mars_spear",
      MARS_IMPALE = "modifier_mars_spear_impale",
      MARS_PIN = "modifier_mars_spear_stun",
      MARS_IMPACT = "mars_spear_impact",
      MARS_BURN = "modifier_special_mars_spear_burning_trail_burn";
  private final List<Particle> marsImpacts = new ArrayList<>();
  private final Set<Integer> endedBurns = new HashSet<>();

  private boolean marsSpearModifier(Modifier m, int j, int tick) throws IOException {
    if (m.isAura()
        || !(MARS_PIN.equals(m.name())
            || MARS_IMPALE.equals(m.name())
            || "modifier_knockback".equals(m.name()))) return false;
    Cast c = castIndex.byAbility.get(m.ability());
    if (c == null
        || !MARS_SPEAR.equals(c.key())
        || c.source() != m.caster()
        || c.slot() < 0
        || Objects.equals(game.team(j), game.team(c.slot()))
        || !"mars".equals(game.heroName(c.slot()))
        || !rules.enabled(c.key())
        || input.now - c.time() > 1500
        || !MARS_SPEAR.equals(input.spell(input.entity(m.ability())))) return false;
    if (MARS_PIN.equals(m.name())) timedLink(m, j, c.slot(), c.key(), tick, c.id());
    else displacement(m, c, j, tick, null, false);
    return true;
  }

  // Two simulation ticks can share one packet. Test the measured segment
  // within that interval, clamped to the launch and to the reported range.
  static boolean marsSweep(
      double x, double y, double vx, double vy, int elapsed, double distance, double tolerance) {
    double speed = Math.hypot(vx, vy);
    if (!(speed > 0 && distance > 0 && elapsed >= 0)) return false;
    double lo = Math.max(0, (elapsed - 70) * speed / 1000),
        hi = Math.min(distance, (elapsed + 70) * speed / 1000);
    double along = Math.max(lo, Math.min(hi, (x * vx + y * vy) / speed));
    return lo <= hi && Math.hypot(x - vx * along / speed, y - vy * along / speed) <= tolerance;
  }

  private boolean marsSweep(Object[] f, double x, double y, int tolerance) {
    return marsSweep(
        x - (float) f[10],
        y - (float) f[11],
        (float) f[12],
        (float) f[13],
        input.now - (int) f[0],
        (float) f[16],
        tolerance);
  }

  // The Shard's periodic damage shares the inflictor. A contact needs
  // a unique hit and a live flight. For damage without a controller
  // (e.g. a lethal hit), also require a measured sweep and no burn.
  private void marsSpearHits() {
    for (int i = journal.hits.size() - 1; i >= 0; i--) {
      Object[] h = journal.hits.get(i);
      if ((int) h[7] != input.packetTick) break;
      int actor = (int) h[2], j = (int) h[3], victim = (int) h[8];
      if (!h[1].equals(journal.names.get(MARS_SPEAR))
          || actor < 0
          || j < 0
          || Objects.equals(game.team(actor), game.team(j))
          || (int) h[9] <= 0
          || !"mars".equals(game.heroName(actor))
          || input.slot(victim) != j) continue;
      Object[] flight = null;
      for (Object[] f : travel.linear.values())
        if (f[2].equals(h[1])
            && f[3].equals(actor)
            && (int) f[6] >= 0
            && f[7].equals(handle(game.hero(actor)))) {
          if (flight != null) {
            flight = null;
            break;
          }
          flight = f;
        }
      if (flight == null) continue;
      boolean unique = true;
      for (int q = journal.hits.size() - 1; q >= 0; q--) {
        Object[] other = journal.hits.get(q);
        if ((int) other[7] != input.packetTick) break;
        if (q != i
            && h[1].equals(other[1])
            && h[2].equals(other[2])
            && h[8].equals(other[8])
            && (int) other[9] > 0) {
          unique = false;
          break;
        }
      }
      if (!unique) continue;
      Object[] c = journal.casts.get((int) flight[6]);
      boolean carried = false;
      for (Modifier m : tablesIn.pendingMods)
        if (m.parent() == victim
            && c[5].equals(m.caster())
            && c[6].equals(m.ability())
            && (MARS_IMPALE.equals(m.name()) || "modifier_knockback".equals(m.name()))) {
          carried = true;
          break;
        }
      if (!carried) {
        // The hero hull adds 24 units, integer rounding at most one.
        int width = (int) flight[18];
        if (width <= 0
            || !marsSweep(flight, (int) h[5], (int) h[6], width + 25)
            || endedBurns.contains(victim)
            || tablesIn.modifiers.values().stream()
                .anyMatch(m -> m.parent() == victim && MARS_BURN.equals(m.name()))) continue;
      }
      h[13] = flight[6];
    }
  }

  // The combat log can be a tick on either side of the packet clock.
  // Use this same contact for the projectile and all its passengers.
  private int marsPinTime(int actor, int source, int ability) {
    int at = -1;
    for (Modifier pin : tablesIn.pendingMods)
      if (MARS_PIN.equals(pin.name())
          && pin.caster() == source
          && pin.ability() == ability
          && input.slot(pin.parent()) >= 0) {
        int t =
            statusTime(
                input.packetTick, input.slot(pin.parent()), actor, MARS_PIN, true, input.now);
        if (at < 0 || t < at) at = t;
      }
    return at;
  }

  // CP0 is the spear tip (not a passenger's body), CP1 the velocity.
  // A double pin sends two copies of the very same collision particle.
  private void marsSpearImpact(Object[] f) throws IOException {
    int cast = (int) f[6], actor = (int) f[3];
    if (cast < 0
        || actor < 0
        || !"mars".equals(game.heroName(actor))
        || !f[2].equals(journal.names.get(MARS_SPEAR))) return;
    int pin = marsPinTime(actor, (int) f[7], (int) journal.casts.get(cast)[6]);
    int at = Math.max((int) f[0], pin < 0 ? input.now : pin);
    f[1] = at;
    Point point = null;
    for (Particle p : marsImpacts)
      if (p.origin != null
          && f[7].equals(p.caster)
          && Math.hypot(p.ux - (float) f[12], p.uy - (float) f[13]) < 1
          && marsSweep(f, p.origin.x(), p.origin.y(), 1)) {
        if (point != null && !point.near(p.origin)) return;
        point = p.origin;
      }
    if (point == null) return;
    int proof =
        BattleRules.PARTICLE | BattleRules.SPECIAL | BattleRules.INSTANT | BattleRules.TERMINAL;
    journal.add(
        journal.regions,
        at,
        at,
        cast,
        f[9],
        point.x(),
        point.y(),
        0,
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
        0,
        0,
        f[0],
        input.now,
        -1);
  }

  private Point observe(Cast c, Log l, Entity unit, Point start) throws IOException {
    if (REBUKE.equals(c.key())) rebuke(c, unit);
    return start;
  }

  private void reset() {
    marsImpacts.clear();
    endedBurns.clear();
    shieldsUp.clear();
  }

  private void afterModifiers(int tick) throws IOException {
    if (!shieldsUp.isEmpty()
        || !intervals.motionTimes.isEmpty()
        || !journal.hits.isEmpty() && (int) journal.hits.get(journal.hits.size() - 1)[7] == tick)
      marsPacket(tick);
  }

  private void openBeforeChannels() throws IOException {
    for (RaisedShield shield : shieldsUp) shield.close(input.now + 1);
  }

  private void diagnostic(Map<String, Object> audit) throws IOException {
    if (game.heroNames().contains("mars") && rules.enabled(MARS_SPEAR))
      audit.put("marsEvidence", 1);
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
    // The public event list intentionally omits private motion controllers.
    // Recover only their clocks, never a unit identity from a display name.
    if (game.active()
        && realTarget
        && "mars".equals(actor)
        && k != null
        && (k.startsWith("modifier_mars_")
            || k.startsWith("modifier_magnataur_")
            || "modifier_knockback".equals(k))
        && (type.equals("modifier_add") || type.equals("modifier_remove")))
      intervals.motionTimes.merge(
          new MotionStamp(actor, target, k, type.equals("modifier_add")),
          input.logTime(e),
          (a, b) -> a.equals(b) ? a : -1);
  }

  private void ended(Modifier old) {
    if (MARS_BURN.equals(old.name())) endedBurns.add(old.parent());
  }

  private void live(String k, CDOTAModifierBuffTableEntry entry) {
    if (ARENA_MOD.equals(k) && entry.hasCreationTime() && game.active())
      formArena(entry.getParent(), entry.getCaster(), entry.getAbility(), entry.getCreationTime());
  }

  private boolean consume(Modifier m, int tick, int j) throws IOException {
    if (j >= 0 && (marsSpearModifier(m, j, tick) || marsControl(m, j, tick))) return true;
    return false;
  }

  private void displacement(Modifier m, Cast c, int j, int tick, Point origin, boolean instant)
      throws IOException {
    if (j < 0 || c.slot() < 0 || m.serial() <= 0 || input.slot(m.parent()) != j) return;
    Object[] link = timedLink(m, j, c.slot(), c.key(), tick, c.id());
    Entity hero = game.hero(j);
    if (!actors.previousHeroAlive[j] || actors.previousHeroHandle[j] != handle(hero)) return;
    Point start = origin;
    if (start == null) start = actors.previous[j];
    if (start == null) return;
    int vision = actors.previousHeroMask[j] & input.mask(hero) & input.mask(game.hero(c.slot()));
    forceIndex.displacements.put(m.serial(), new Displacement(m, c, j, start, vision, link));
  }

  private boolean displaced(Displacement d) throws IOException {
    Modifier m = d.mod();
    int j = d.target(), from = (int) d.link()[0], end = (int) d.link()[9];
    Entity hero = game.hero(j);
    boolean lost =
        handle(hero) != m.parent() || !awake(hero) || tablesIn.deleted.contains(m.parent());
    Point to = null;
    if (lost) {
      // Keep the observed prefix of a fatal displacement. A death
      // position or replacement handle must not become its landing.
      if (end < 0) {
        d.link()[9] = end = Math.max(from, input.now);
        intervals.remove(m.serial());
        intervals.heroEffects.remove(m.serial(), d.link());
      }
      if (actors.previousHeroAlive[j] && actors.previousHeroHandle[j] == m.parent())
        to = actors.previous[j];
    }
    if (MARS_IMPALE.equals(m.name())) {
      // An impale can linger after a pin, including a lethal one.
      // Keep the raw serial lifetime independent of the motion.
      int stop = marsPinTime(d.cast().slot(), m.caster(), m.ability());
      if (stop < 0)
        for (int id : launchData.stops) {
          Object[] f = travel.linear.get(id);
          if (f != null && (int) f[6] == d.cast().id()) {
            stop = input.now;
            break;
          }
        }
      if (stop >= 0 && (end < 0 || end > stop)) end = stop;
    }
    if (end < 0 && game.active()) return false;
    if (end < 0) end = input.now;
    if (to == null && !lost) to = position(hero);
    if (to == null || end <= from || d.from().near(to)) return true;
    int vis =
        d.vision()
            & (lost ? actors.previousHeroMask[j] : input.mask(hero))
            & input.mask(game.hero(d.cast().slot()));
    journal.add(
        journal.moves,
        from,
        end,
        d.cast().id(),
        j,
        x(d.from()),
        y(d.from()),
        x(to),
        y(to),
        vis,
        m.parent(),
        0,
        m.serial());
    return true;
  }

  private void started() throws IOException {
    if (!travel.linear.isEmpty()
        && journal.names.containsKey(MARS_SPEAR)
        && rules.enabled(MARS_SPEAR)) marsSpearHits();
  }

  private void resetPacket() {
    marsImpacts.clear();
    endedBurns.clear();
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
    boolean mars =
        MARS_SPEAR.equals(k)
            && actor >= 0
            && "mars".equals(game.heroName(actor))
            && cast != null
            && cast.source() == l.source()
            && cast.tick() == input.packetTick
            && rules.enabled(k)
            && k.equals(l.resource());
    if (MARS_SPEAR.equals(k) && !mars) width = null;
    if (width != null
        && mars
        && !(l.fowRadius() > 0 && Math.abs(l.fowRadius() - (width.near() + bonus)) <= 1))
      width = null;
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
    if (mars && Math.abs(cast.time() - input.now) <= 70) line[0] = cast.time();
    travel.linearSources.put(l.id(), "mars");
    if (travel.linear.put(l.id(), line) != null) journal.note("linearReuse");
  }

  private void stop(int h, Object[] row) throws IOException {
    if (row != null && (int) row[0] <= input.now) {
      // A same-tick destroy still proves a launch. A zero length
      // interval must not invent visible travel or a hit.
      row[1] = input.now;
      if (row[2].equals(journal.names.get(MARS_SPEAR)) && rules.enabled(MARS_SPEAR))
        marsSpearImpact(row);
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
      if (i == 1 && BASH.equals(p.name) && v.getX() == v.getY() && v.getY() == v.getZ())
        p.width = v.getX();
      if (MARS_IMPACT.equals(p.name) && i == 1) {
        p.ux = v.getX();
        p.uy = v.getY();
      }
      if (i == 0) {
        p.origin = world(v.getX(), v.getY());
        p.startZ = v.getZ();
        if (cp.hasOrientation() && BASH.equals(p.name)) {
          var q = cp.getOrientation();
          p.ux = 1 - 2 * q.getZ() * q.getZ();
          p.uy = 2 * q.getZ() * q.getW();
        }
      }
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
    if (MARS_IMPACT.equals(p.name)
        && rules.enabled(MARS_SPEAR)
        && input.slot(p.caster) >= 0
        && "mars".equals(game.heroName(input.slot(p.caster)))) {
      marsImpacts.add(p);
      return true;
    }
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
    intervals.register("mars", m);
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
