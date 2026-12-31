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

/** Match-local evidence and event handlers for marci. */
final class HeroMarciEvents {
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
    new HeroMarciEvents(registry);
  }

  private HeroMarciEvents(BattleRegistry registry) {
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
    registry.require(BattleCycle.class).reset.on("marci", 0, this::reset);
    registry.require(BattleObjectEvents.class).afterModifiers.on("marci", 20, this::afterModifiers);
    registry.require(BattleTableEvents.class).refresh.on("marci", this::refresh);
    registry.require(BattleTableEvents.class).forget.on("marci", this::forget);
    registry.require(BattleTableEvents.class).motionOrigin.on("marci", this::motionOrigin);
    registry.require(BattleModifierEvents.class).consume.on("marci", 30, this::consume);
    registry.require(BattleParticleEvents.class).control.on("marci", this::control);
    registry.require(BattleParticleEvents.class).advance.on("marci", this::advanceParticle);
    registry.require(BattleTableEvents.class).endAt.on("marci", this::endAt);
  }

  private static final String DISPOSE_FX = "marci_dispose_land_aoe",
      REBOUND_FX = "marci_rebound_bounce_impact",
      PULSE_FX = "marci_unleash_pulse";

  private record ArcOrigin(Point point, int visibility) {}

  private record ArcMotion(
      Cast cast, Modifier mod, int stage, int target, int start, ArcOrigin origin, Area track) {}

  private final Map<Integer, ArcOrigin> arcOrigins = new HashMap<>();
  private final Map<Integer, ArcMotion> arcs = new LinkedHashMap<>();
  private Cast unleash;
  private int unleashSerial;

  private static int arcStage(Modifier m) {
    return switch (m.name()) {
      case "modifier_marci_grapple_victim_motion" -> 1;
      case "modifier_marci_lunge_tracking_motion" -> 2;
      case "modifier_marci_lunge_arc" -> m.parent() == m.caster() ? 3 : 4;
      default -> 0;
    };
  }

  private void startArc(Modifier m, int tick) throws IOException {
    int stage = arcStage(m);
    ArcOrigin origin = arcOrigins.remove(m.serial());
    Cast c = castIndex.byAbility.get(m.ability());
    if (origin == null
        || origin.point == null
        || c == null
        || c.source() != m.caster()
        || c.slot() < 0
        || (c.flags() & 33) != 0
        || !rules.enabled(c.key())
        || input.now - c.time() > 2000
        || !"marci".equals(game.heroName(c.slot()))
        || !(stage == 1 ? DISPOSE : REBOUND).equals(c.key())) return;
    if (stage == 1 || stage == 4) {
      if (good(c.target()) && c.target() != m.parent() || m.parent() == m.caster()) return;
    } else if (m.parent() != m.caster()) return;
    int target = input.slot(m.parent()),
        start = tick == c.tick() ? c.time() : Math.max(c.time(), input.now);
    // The tracking modifier sometimes lingers for another packet after
    // the second leap starts. Both legs share the observed turning point.
    if (stage == 3)
      for (var it = arcs.values().iterator(); it.hasNext(); ) {
        ArcMotion leg = it.next();
        if (leg.cast != c || leg.stage != 2) continue;
        Entity unit = input.entity(m.parent());
        Point pivot = position(unit);
        if (pivot == null) break;
        it.remove();
        origin = new ArcOrigin(pivot, input.mask(unit));
        finishArc(leg, start, pivot, origin.visibility);
        break;
      }
    Area track =
        target < 0
            ? areaRows.begin(
                c,
                m.parent(),
                m.serial(),
                start,
                0,
                origin.point,
                BattleRules.ENTITY | BattleRules.SPECIAL)
            : null;
    arcs.put(m.serial(), new ArcMotion(c, m, stage, target, start, origin, track));
  }

  private void finishArc(ArcMotion a, int end, Point to, int visibility) throws IOException {
    Point from = a.origin.point;
    Modifier m = a.mod;
    if (to == null || end <= a.start || from.near(to)) return;
    if (a.track != null)
      journal.add(
          journal.regions,
          a.start,
          end,
          a.cast.id(),
          m.parent(),
          x(from),
          y(from),
          0,
          0,
          a.origin.visibility,
          a.track.evidence,
          a.start,
          a.track.changes,
          List.of(),
          BattleRules.BAND,
          a.start,
          m.serial());
    journal.add(
        journal.moves,
        a.start,
        end,
        a.cast.id(),
        a.target,
        x(from),
        y(from),
        x(to),
        y(to),
        visibility & a.origin.visibility,
        m.parent(),
        a.stage,
        m.serial());
  }

  private void updateArcs() throws IOException {
    arcOrigins.clear();
    if (unleash != null && tablesIn.endedMods.contains(unleashSerial)) unleash = null;
    for (var it = arcs.values().iterator(); it.hasNext(); ) {
      ArcMotion a = it.next();
      Modifier m = a.mod;
      if (a.track != null && input.now >= a.start) a.track.sample();
      if (!tablesIn.endedMods.contains(m.serial())
          && !tablesIn.deleted.contains(m.parent())
          && input.now - a.start < 3000) continue;
      it.remove();
      Entity unit = input.entity(m.parent());
      if (tablesIn.endedMods.contains(m.serial()))
        finishArc(a, input.now, position(unit), input.mask(unit));
    }
  }

  private void marciImpact(int particle, Particle p, int tick) throws IOException {
    String skill =
        switch (p.name) {
          case DISPOSE_FX -> DISPOSE;
          case REBOUND_FX -> REBOUND;
          case PULSE_FX -> UNLEASH;
          default -> null;
        };
    if (skill == null
        || !rules.enabled(skill)
        || p.origin == null
        || !(p.width > 0 && p.width < 4000)) return;
    // A chain can finish well after the ten-second recent cast queue.
    // The live Unleash modifier also covers Scepter's extra pulses.
    Cast c = UNLEASH.equals(skill) ? unleash : castIndex.closest(skill, p.caster, 0, 2000);
    if (c == null
        || c.source() != p.caster
        || c.slot() < 0
        || (c.flags() & 33) != 0
        || !"marci".equals(game.heroName(c.slot()))) return;
    int at = Math.max(input.now, c.time());
    for (int i = journal.hits.size() - 1; i >= 0; i--) {
      Object[] h = journal.hits.get(i);
      if ((int) h[7] != tick) break;
      if ((int) h[2] == c.slot() && h[1].equals(journal.casts.get(c.id())[1])) {
        at = (int) h[0];
        break;
      }
    }
    journal.add(
        journal.regions,
        at,
        at,
        c.id(),
        c.source(),
        p.origin.x(),
        p.origin.y(),
        Math.round(p.width),
        0,
        input.mask(input.entity(c.source())),
        BattleRules.PARTICLE | BattleRules.SIZE | BattleRules.SPECIAL | BattleRules.INSTANT,
        at,
        List.of(),
        List.of(),
        0,
        at,
        particle);
    p.used = true;
  }

  private static final String DISPOSE = "marci_grapple",
      REBOUND = "marci_companion_run",
      UNLEASH = "marci_unleash";

  private void reset() {
    targetCreation.clear();
    arcOrigins.clear();
    arcs.clear();
    unleash = null;
  }

  private void afterModifiers(int tick) throws IOException {
    if (!arcs.isEmpty() || !arcOrigins.isEmpty() || unleash != null) updateArcs();
  }

  private final Map<Integer, Float> targetCreation = new HashMap<>();

  private boolean refresh(int id, String k, CDOTAModifierBuffTableEntry entry, Modifier old) {
    if (entry != null
        && ("modifier_marci_unleash_pulse_silence".equals(k))
        && entry.hasCreationTime()) {
      Float before = targetCreation.put(entry.getSerialNum(), entry.getCreationTime());
      // Refresh of an existing entity can keep its serial. A newer
      // creation time, not a stack packet, restarts the advertised clock.
      if (old != null
          && old.serial() == entry.getSerialNum()
          && old.parent() == entry.getParent()
          && before != null
          && entry.getCreationTime() > before + .01f
          && entry.hasDuration()) {
        Modifier refreshed =
            new Modifier(
                old.serial(),
                old.parent(),
                old.caster(),
                old.ability(),
                old.aura(),
                old.name(),
                entry.getAbilityLevel(),
                millis(entry.getDuration()),
                old.isAura());
        tablesIn.modifiers.put(id, refreshed);
        tablesIn.pendingMods.add(refreshed);
        return true;
      }
    }
    return false;
  }

  private void forget(Modifier old) {
    targetCreation.remove(old.serial());
  }

  private void motionOrigin(Modifier mod) {
    // The first entity update has already moved the unit by the end
    // of this packet. Retain the point before motion, including creeps.
    if (game.active() && arcStage(mod) > 0) {
      Entity unit = input.entity(mod.parent());
      arcOrigins.put(mod.serial(), new ArcOrigin(position(unit), input.mask(unit)));
    }
  }

  private boolean consume(Modifier m, int tick, int j) throws IOException {
    if (arcStage(m) > 0) {
      startArc(m, tick);
      return true;
    }
    if (m.isAura() || m.duration() <= 0) return false;
    int actor = input.slot(m.caster()), target = input.slot(m.parent());
    if (actor < 0 || target < 0) return false;
    String skill =
        switch (m.name()) {
          case "modifier_marci_unleash", "modifier_marci_unleash_pulse_silence" -> UNLEASH;
          case "modifier_stunned" -> REBOUND;
          default -> null;
        };
    if (skill == null
        || !skill.startsWith(game.heroName(actor) + "_")
        || !rules.enabled(skill)
        || !skill.equals(input.spell(input.entity(m.ability())))) return false;
    if (UNLEASH.equals(skill) && actor == target && ("modifier_" + UNLEASH).equals(m.name())) {
      Cast c = castIndex.byAbility.get(m.ability());
      if (c != null && c.source() == m.caster() && c.key().equals(skill)) {
        unleash = c;
        unleashSerial = m.serial();
      }
    }
    timedLink(m, target, actor, skill, tick);
    return true;
  }

  private void control(Particle p, CUserMsg_ParticleManager m) {
    if (m.hasUpdateParticleTransform()) {
      var cp = m.getUpdateParticleTransform();
      int i = cp.getControlPoint();
      if (!cp.hasPosition()) return;
      var v = cp.getPosition();
      if (DISPOSE_FX.equals(p.name) || PULSE_FX.equals(p.name) || REBOUND_FX.equals(p.name)) {
        boolean rebound = REBOUND_FX.equals(p.name);
        if (i == (rebound ? 10 : 0)) p.origin = world(v.getX(), v.getY());
        if (i == (rebound ? 9 : 1) && v.getX() == v.getY() && v.getY() == v.getZ())
          p.width = v.getX();
        return;
      }
      if (i == 0) {
        p.origin = world(v.getX(), v.getY());
        p.startZ = v.getZ();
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
    if (p.age == 0 && p.name.startsWith("marci_")) marciImpact(id, p, tick);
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
    intervals.register("marci", m);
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
