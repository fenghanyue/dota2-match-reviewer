package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleFlightIndex.Tracking;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;

/** Match-local evidence and event handlers for alchemist. */
final class HeroAlchemistEvents {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattleCastIndex castIndex;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleIntervals intervals;
  private final BattleMarkers markers;
  private final BattleFlightIndex travel;
  private final BattleAttributes traits;
  private final BattleHitEvents damageIn;

  static void install(BattleRegistry registry) {
    new HeroAlchemistEvents(registry);
  }

  private HeroAlchemistEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    castIndex = registry.require(BattleCastIndex.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    intervals = registry.require(BattleIntervals.class);
    markers = registry.require(BattleMarkers.class);
    travel = registry.require(BattleFlightIndex.class);
    traits = registry.require(BattleAttributes.class);
    damageIn = registry.require(BattleHitEvents.class);
    registry.require(BattleReleases.class).accepted.on("alchemist", this::accepted);
    registry.require(BattleModifierEvents.class).consume.on("alchemist", 70, this::consume);
    registry.require(BattleHitEvents.class).observed.on("alchemist", this::observed);
    registry.require(BattleTableEvents.class).endAt.on("alchemist", this::endAt);
  }

  private boolean alchemistModifier(Modifier m, int tick) throws IOException {
    int actor = input.slot(m.caster()), target = input.slot(m.parent());
    if (actor < 0 || target < 0 || m.isAura() || !"alchemist".equals(game.heroName(actor)))
      return false;
    String skill = input.spell(input.entity(m.ability()));
    if (skill == null || !rules.enabled(skill)) return false;
    boolean self = target == actor && m.parent() == m.caster();
    if (!(self
            && (skill.equals("alchemist_unstable_concoction")
                    && m.name().equals("modifier_" + skill)
                || skill.equals("alchemist_chemical_rage") && m.name().equals("modifier_" + skill))
        || m.name().equals("modifier_stunned")
            && (skill.equals("alchemist_unstable_concoction_throw")
                || self && skill.equals("alchemist_unstable_concoction")))) return false;
    timedLink(m, target, actor, skill, tick);
    return true;
  }

  private void accepted(Cast c, Log l, Entity unit, int target, Point at) throws IOException {
    int actor = c.slot();
    int source = c.source();
    int time = c.time();
    int flags = c.flags();
    if (actor >= 0
        && good(source)
        && "alchemist".equals(game.heroName(actor))
        && (flags & (1 | 32 | 256)) == 0
        && (c.key().equals("alchemist_unstable_concoction")
            || c.key().equals("alchemist_unstable_concoction_throw"))) {
      int bonus =
          traits.areaBonus(c)
              + (castIndex
                      .talents
                      .getOrDefault(source, Set.of())
                      .contains("special_bonus_unique_alchemist")
                  ? 150
                  : 0);
      phase(time, time + 1, actor, c.key(), source, -1, null, null, l.mask(), c.id(), 250 + bonus);
    }
  }

  private boolean consume(Modifier m, int tick, int j) throws IOException {
    return alchemistModifier(m, tick);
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
    intervals.register("alchemist", m);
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
