package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.io.IOException;

/** Health observations and source binding for forest_troll_high_priest_heal_amp_aura. */
final class UnitForestTrollHighPriestHealAmpAuraContact {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattleFeed game;
  private final BattleHitEvents damageIn;

  static void install(BattleRegistry registry) {
    new UnitForestTrollHighPriestHealAmpAuraContact(registry);
  }

  private UnitForestTrollHighPriestHealAmpAuraContact(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    game = registry.require(BattleFeed.class);
    damageIn = registry.require(BattleHitEvents.class);
    registry
        .require(BattleHitEvents.class)
        .observed
        .on("forest_troll_high_priest_heal_amp_aura", this::observed);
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
    }
  }
}
