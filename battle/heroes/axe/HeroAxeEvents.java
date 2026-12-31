package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;

/** Match-local evidence and event handlers for axe. */
final class HeroAxeEvents {
  private final BattleUnitEvents unitFilters;
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattleCombatLog logbook;
  private final BattleCastIndex castIndex;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleParticles effects;
  private final BattleIntervals intervals;
  private final BattleAttributes traits;
  private final BattleHitEvents damageIn;

  static void install(BattleRegistry registry) {
    new HeroAxeEvents(registry);
  }

  private HeroAxeEvents(BattleRegistry registry) {
    unitFilters = registry.require(BattleUnitEvents.class);
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    logbook = registry.require(BattleCombatLog.class);
    castIndex = registry.require(BattleCastIndex.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    effects = registry.require(BattleParticles.class);
    intervals = registry.require(BattleIntervals.class);
    traits = registry.require(BattleAttributes.class);
    damageIn = registry.require(BattleHitEvents.class);
    registry.require(BattleReleases.class).observe.on("axe", this::observe);
    registry.require(BattleLogEvents.class).captureStatus.on("axe", this::captureStatus);
    registry.require(BattleModifierEvents.class).consume.on("axe", 10, this::consume);
    registry.require(BattleHitEvents.class).observed.on("axe", this::observed);
    registry.require(BattleTableEvents.class).endAt.on("axe", this::endAt);
  }

  private static final String AXE_CALL = "axe_berserkers_call",
      AXE_TAUNT = "modifier_" + AXE_CALL,
      AXE_CULL = "axe_culling_blade",
      AXE_CALL_RING = "axe_beserkers_call_owner",
      AXE_REWARD = "modifier_axe_culling_blade_permanent";
  private static final int AXE_EXECUTE = 65536;

  private Cast axeCullCast(Log hit, int actor, int target) {
    if (actor < 0
        || target <= 0
        || !"axe".equals(hit.actor())
        || !AXE_CULL.equals(hit.name())
        || (hit.flags() & (1 | 32 | 128 | 256)) != 0
        || !rules.enabled(AXE_CULL)) return null;
    int source = handle(game.hero(actor));
    Cast match = null;
    for (Cast c : castIndex.recent)
      if (c.tick() == hit.tick()
          && c.time() == hit.time()
          && AXE_CULL.equals(c.key())
          && c.source() == source
          && c.target() == target
          && (c.flags() & (1 | 32 | 128 | 256)) == 0) {
        if (match != null) return null;
        match = c;
      }
    return match;
  }

  private boolean axeExecuted(Log hit, Cast cast) {
    // A regular chop also carries the ability name and may occur in
    // the same packet as an unrelated death. Require the target's own
    // inflictor-attributed death plus the source-bound success effect
    // or a same-packet increment of Axe's permanent kill reward. The
    // visual effect can be dispatched ahead of the combat log.
    int deaths = 0, successful = 0, competing = 0, rewards = 0;
    for (Log l : logbook.logs) {
      if (l.tick() != hit.tick()
          || l.time() != hit.time()
          || !Objects.equals(l.actor(), hit.actor())) continue;
      if (l.type().equals("ability") && AXE_CULL.equals(l.name())) competing++;
      if (l.type().equals("modifier_stack_event")
          && AXE_REWARD.equals(l.name())
          && l.realTarget()
          && Objects.equals(l.target(), hit.actor())) rewards++;
      if (l.type().equals("death")
          && l.realTarget()
          && (l.flags() & 128) == 0
          && AXE_CULL.equals(l.name())
          && Objects.equals(l.target(), hit.target())) deaths++;
    }
    if (deaths != 1 || competing != 1) return false;
    for (Particle p : effects.particles.values())
      if (p.age == 0
          && Math.abs(p.created - hit.time()) <= 34
          && p.caster == cast.source()
          && p.owner == cast.source()
          && p.binding == cast.source()
          && "axe_culling_blade_kill".equals(p.name)) successful++;
    return successful == 1 || rewards == 1;
  }

  private void axeCall(Cast c, Entity unit) throws IOException {
    if (c.origin() == null || c.radius() <= 0) return;
    int expected = traits.radius(c);
    // The ring particle is attached to Axe; its CP2 carries the radius.
    // Use the cast packet's entity coordinates, not the blink click or an
    // interpolated frame before the blink.
    float measured = 0;
    for (Particle p : effects.particles.values())
      if (p.age == 0
          && p.caster == c.source()
          && p.owner == c.source()
          && AXE_CALL_RING.equals(p.name)
          && p.width > 0
          && p.width <= 1000) {
        if (measured > 0 && measured != p.width) {
          measured = 0;
          break;
        }
        measured = p.width;
      }
    int size = measured > 0 ? Math.round(measured) : expected;
    int flags = BattleRules.ENTITY | BattleRules.INSTANT | BattleRules.SPECIAL | BattleRules.SIZE;
    if (measured > 0) flags |= BattleRules.PARTICLE;
    journal.add(
        journal.regions,
        c.time(),
        c.time(),
        c.id(),
        c.source(),
        c.origin().x(),
        c.origin().y(),
        size,
        0,
        input.mask(unit),
        flags,
        c.time(),
        List.of(),
        List.of(),
        0,
        c.time(),
        0,
        0,
        0,
        c.time(),
        -1,
        measured,
        expected,
        input.now,
        input.now,
        -1);
  }

  private boolean axeTaunt(Modifier m, int tick) throws IOException {
    if (m.isAura()
        || m.duration() <= 0
        || !AXE_TAUNT.equals(m.name())
        || !AXE_CALL.equals(input.spell(input.entity(m.ability())))
        || !rules.enabled(AXE_CALL)) return false;
    int actor = input.slot(m.caster()), target = input.slot(m.parent());
    if (actor < 0
        || !"axe".equals(game.heroName(actor))
        || actor == target
        || target < 0 && !unitFilters.known("npc_dota_lone_druid_bear", m.parent())) return false;
    Cast cast = castIndex.closest(AXE_CALL, m.caster(), m.ability(), 120);
    if (cast == null
        || cast.tick() != tick
        || cast.ability() != m.ability()
        || (cast.flags() & (1 | 32 | 256)) != 0) return false;
    int from = statusTime(tick, target, actor, m.name(), true, cast.time());
    Object[] previous = intervals.heroEffects.get(m.serial());
    if (previous != null) previous[9] = from;
    Object[] row =
        a(
            from,
            target,
            journal.key(m.name()),
            actor,
            m.aura(),
            m.serial(),
            m.parent(),
            m.caster(),
            journal.key(AXE_CALL),
            -1,
            m.duration(),
            m.ability(),
            input.mask(input.entity(m.parent())),
            cast.id());
    journal.add(journal.links, row);
    intervals.heroEffects.put(m.serial(), row);
    intervals.register("axe", m);
    return true;
  }

  private Point observe(Cast c, Log l, Entity unit, Point start) throws IOException {
    int actor = c.slot();
    int flags = c.flags();
    if (AXE_CALL.equals(c.key())
        && actor >= 0
        && "axe".equals(l.actor())
        && (flags & (1 | 32 | 256)) == 0
        && rules.enabled(AXE_CALL)) axeCall(c, unit);
    return start;
  }

  private boolean captureStatus(
      String actor, String target, String k, String type, boolean realActor, boolean realTarget) {
    return realActor
        && realTarget
        && "axe".equals(actor)
        && actor.equals(target)
        && type.equals("modifier_stack_event")
        && AXE_REWARD.equals(k)
        && rules.enabled(AXE_CULL);
  }

  private boolean consume(Modifier m, int tick, int j) throws IOException {
    return axeTaunt(m, tick);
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
      Cast cull = axeCullCast(l, actor, victim);
      boolean execute = cull != null && axeExecuted(l, cull);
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
          l.flags() | (execute ? AXE_EXECUTE : 0),
          cull == null ? -1 : cull.id());
    }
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
