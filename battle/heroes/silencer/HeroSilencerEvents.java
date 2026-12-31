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

/** Match-local evidence and event handlers for silencer. */
final class HeroSilencerEvents {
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
  private final BattleMarkers markers;
  private final BattleAttributes traits;
  private final BattleHitEvents damageIn;
  private final BattleParticleEvents particlesIn;

  static void install(BattleRegistry registry) {
    new HeroSilencerEvents(registry);
  }

  private HeroSilencerEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    commands = registry.require(BattleCommands.class);
    castIndex = registry.require(BattleCastIndex.class);
    tablesIn = registry.require(BattleStatusInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    effects = registry.require(BattleParticles.class);
    areaRows = registry.require(BattleRegions.class);
    markers = registry.require(BattleMarkers.class);
    traits = registry.require(BattleAttributes.class);
    damageIn = registry.require(BattleHitEvents.class);
    particlesIn = registry.require(BattleParticleEvents.class);
    registry.require(BattleCompletion.class).unitRows.on("silencer", 20, this::unitRows);
    registry.require(BattleCycle.class).reset.on("silencer", 0, this::reset);
    registry.require(BattleTableEvents.class).refresh.on("silencer", this::refresh);
    registry.require(BattleTableEvents.class).forget.on("silencer", this::forget);
    registry.require(BattleCompletion.class).lastTracked.on("silencer", 0, this::lastTracked);
    registry.require(BattleObjectEvents.class).tracked.on("silencer", 0, this::tracked);
    registry.require(BattleHitEvents.class).observed.on("silencer", this::observed);
    registry.require(BattleParticleEvents.class).pulse.on("silencer", this::pulse);
    registry.require(BattleParticleEvents.class).advance.on("silencer", this::advanceParticle);
  }

  private static final String SIL_LAST = "silencer_last_word",
      SIL_GLOBAL = "silencer_global_silence",
      SIL_CURSE = "silencer_curse_of_the_silent",
      SIL_AREA_TALENT = "special_bonus_unique_silencer_4";
  private final List<Object[]> silencerStates = new ArrayList<>();

  private static int silencerKind(String name) {
    if (name == null) return -1;
    return switch (name) {
      case "modifier_" + SIL_LAST -> 0;
      case "modifier_" + SIL_LAST + "_disarm" -> 1;
      case "modifier_" + SIL_GLOBAL -> 2;
      case "modifier_" + SIL_CURSE -> 3;
      default -> -1;
    };
  }

  private int silencerMeepoHit(int actor, int owner) {
    int source = handle(game.hero(actor)), victim = 0;
    // Combat-log hero names do not distinguish the Geomancers. Bind
    // only a unique same-packet silence application to its full handle.
    for (Modifier m : tablesIn.pendingMods) {
      if (m.caster() != source
          || !("modifier_" + SIL_LAST + "_disarm").equals(m.name())
          || !SIL_LAST.equals(input.spell(input.entity(m.ability())))) continue;
      Entity unit = input.entity(m.parent());
      if (!"meepo".equals(game.unitName(unit))
          || (input.slot(m.parent()) != owner && input.ownerSlot(unit) != owner)) continue;
      if (victim != 0 && victim != m.parent()) return 0;
      victim = m.parent();
    }
    return victim;
  }

  private void unitRows(Map<String, Object> out) throws IOException {
    if (game.heroNames().contains("silencer")
        && (rules.enabled(SIL_LAST) || rules.enabled(SIL_GLOBAL) || rules.enabled(SIL_CURSE)))
      out.put("silencerStates", silencerStates);
  }

  private final Map<Integer, Float> targetCreation = new HashMap<>();

  private void reset() {
    trackedDebuffs.clear();
    targetCreation.clear();
  }

  private boolean refresh(int id, String k, CDOTAModifierBuffTableEntry entry, Modifier old) {
    if (entry != null
        && ("modifier_#SIL_LAST#".equals(k)
            || "modifier_#SIL_LAST#_disarm".equals(k)
            || "modifier_#SIL_GLOBAL#".equals(k)
            || "modifier_#SIL_CURSE#".equals(k))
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

  private final Map<Integer, TrackedDebuff> trackedDebuffs = new LinkedHashMap<>();

  // A modifier on an unselected Meepo or another carrier needs a
  // separate position and vision stream. Never borrow a roster path.
  private final class TrackedDebuff {
    final Modifier m;
    final List<Object[]> rows;
    final int from, kind, target, actor, targetMask, sourceMask;
    final boolean copy;
    final List<Integer> track = new ArrayList<>();

    TrackedDebuff(
        List<Object[]> rows, Modifier m, int kind, int target, int actor, boolean copy, int start) {
      this.rows = rows;
      from = start;
      this.m = m;
      this.kind = kind;
      this.target = target;
      this.actor = actor;
      this.copy = copy;
      targetMask = input.mask(input.entity(m.parent()));
      sourceMask = input.mask(input.entity(m.caster()));
    }

    void sample() throws IOException {
      if (!copy) return;
      Entity unit = input.entity(m.parent());
      Point point = position(unit);
      int x = x(point), y = y(point), vis = input.mask(unit), n = track.size();
      if (point == null
          || n > 0 && track.get(n - 3) == x && track.get(n - 2) == y && track.get(n - 1) == vis)
        return;
      journal.point();
      track.add(n == 0 ? from : input.now);
      track.add(x);
      track.add(y);
      track.add(vis);
    }

    void close(int end) throws IOException {
      trimAfter(track, 4, end - 1);
      if (end <= from || copy && track.isEmpty()) return;
      Object[] row =
          a(
              from,
              end,
              kind,
              target,
              actor,
              m.parent(),
              m.serial(),
              m.duration(),
              targetMask,
              sourceMask,
              copy ? 1 : 0,
              track);
      journal.add(rows, row);
    }
  }

  private void lastTracked() throws IOException {
    for (TrackedDebuff state : trackedDebuffs.values()) state.close(input.now + 1);
  }

  private void tracked(int tick) throws IOException {
    for (var it = trackedDebuffs.values().iterator(); it.hasNext(); ) {
      TrackedDebuff state = it.next();
      if (tablesIn.endedMods.contains(state.m.serial()) || endedUnit(state.m.parent())) {
        int end = input.now;
        state.close(end);
        it.remove();
      } else state.sample();
    }
    for (Modifier m : tablesIn.pendingMods) {
      int kind = silencerKind(m.name());
      if (kind < 0 || tablesIn.endedMods.contains(m.serial()) || endedUnit(m.parent())) continue;
      int actor = input.slot(m.caster()), target = input.slot(m.parent());
      if (actor < 0 || m.caster() == m.parent()) continue;
      String button = input.spell(input.entity(m.ability()));
      if (!"silencer".equals(game.heroName(actor))) continue;
      String expected = kind < 2 ? SIL_LAST : kind == 2 ? SIL_GLOBAL : SIL_CURSE;
      if (!rules.enabled(expected)
          || !(expected.equals(button) || kind == 3 && SIL_GLOBAL.equals(button))) continue;
      Entity unit = input.entity(m.parent());
      boolean copy = target < 0;
      if (copy) {
        // A Geomancer has no selected-hero path. Keep the attacked
        // handle and its own vision/position, never the main hero's.
        if (!"meepo".equals(game.unitName(unit))) continue;
        target = input.ownerSlot(unit);
        if (target < 0 || !"meepo".equals(game.heroName(target))) continue;
      }
      if (Objects.equals(game.team(actor), game.team(target))) continue;
      TrackedDebuff state =
          new TrackedDebuff(silencerStates, m, kind, target, actor, copy, input.now);
      TrackedDebuff prior = trackedDebuffs.put(m.serial(), state);
      if (prior != null) prior.close(input.now);
      state.sample();
    }
    for (Iterator<Cast> it = castIndex.recent.descendingIterator(); it.hasNext(); ) {
      Cast c = it.next();
      if (c.tick() < tick) break;
      if (c.tick() != tick
          || !SIL_LAST.equals(c.key())
          || !rules.enabled(SIL_LAST)
          || c.slot() < 0
          || !"silencer".equals(game.heroName(c.slot()))
          || (c.flags() & (1 | 32 | 256)) != 0) continue;
      Object[] cast = journal.casts.get(c.id());
      if (!Integer.valueOf(5).equals(cast[11])
          || !castIndex.talents.getOrDefault(c.source(), Set.of()).contains(SIL_AREA_TALENT))
        continue;
      // Observed point order consumed by the successful cast. The
      // optional late order is usable only when the same cast owns it.
      Point point = c.click();
      if (point == null) {
        int orderTick = (int) cast[15];
        for (Iterator<Order> ordersIt = commands.orders.descendingIterator();
            ordersIt.hasNext(); ) {
          Order order = ordersIt.next();
          if (order.tick() == orderTick
              && order.source() == c.source()
              && order.ability() == c.ability()
              && order.sequence() == commands.consumedOrders.getOrDefault(c.source(), -1)) {
            point = order.point();
            break;
          }
        }
      }
      if (point == null) continue;
      int radius = 250 + traits.areaBonus(c);
      boolean mismatch = false;
      for (Modifier m : tablesIn.pendingMods)
        if (("modifier_" + SIL_LAST).equals(m.name())
            && m.caster() == c.source()
            && m.ability() == c.ability()) {
          Point target = position(input.entity(m.parent()));
          if (target != null && point.distance(target) > radius + 64) {
            mismatch = true;
            break;
          }
        }
      if (mismatch) continue;
      int at = Math.max(c.time(), input.now),
          proof = BattleRules.SPECIAL | BattleRules.SIZE | BattleRules.INSTANT;
      journal.add(
          journal.regions,
          at,
          at,
          c.id(),
          0,
          point.x(),
          point.y(),
          radius,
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
          radius,
          input.now,
          input.now,
          0);
    }
  }

  private void observed(Log l) throws IOException {
    int target = l.realTarget() ? input.slot(l.target()) : -1;
    int actor = l.realActor() ? input.slot(l.actor()) : -1;
    if (actor < 0 && target < 0) return;
    // Never attach a damage tick to the most recent cast by
    // proximity alone. Keep the hit at the observed target.
    int victim = target >= 0 ? handle(game.hero(target)) : damageIn.additionalTarget(l, actor);
    boolean silMeepo =
        actor >= 0
            && "silencer".equals(game.heroName(actor))
            && "meepo".equals(l.target())
            && SIL_LAST.equals(l.name())
            && rules.enabled(SIL_LAST);
    if (silMeepo) {
      int owner = input.slot(l.target());
      if (owner < 0 || !good(victim = silencerMeepoHit(actor, owner))) return;
      target = input.slot(victim); // do not redirect a clone hit to the main hero
    }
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
    }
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

  private boolean endedUnit(int h) {
    return tablesIn.deleted.contains(h) || integer(n(input.entity(h), "m_iHealth"), 0) <= 0;
  }
}
