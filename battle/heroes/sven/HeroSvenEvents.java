package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleFlightIndex.Tracking;
import java.io.IOException;

/** Match-local evidence and event handlers for sven. */
final class HeroSvenEvents {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattleFeed game;
  private final BattleFlightIndex travel;
  private final BattleHitEvents damageIn;

  static void install(BattleRegistry registry) {
    new HeroSvenEvents(registry);
  }

  private HeroSvenEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    game = registry.require(BattleFeed.class);
    travel = registry.require(BattleFlightIndex.class);
    damageIn = registry.require(BattleHitEvents.class);
    registry.require(BattleHitEvents.class).observed.on("sven", this::observed);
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
}
