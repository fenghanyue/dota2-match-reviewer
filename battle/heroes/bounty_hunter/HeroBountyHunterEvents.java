package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;

/** Match-local evidence and event handlers for bounty_hunter. */
final class HeroBountyHunterEvents {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattleFeed game;
  private final BattleRules rules;

  static void install(BattleRegistry registry) {
    new HeroBountyHunterEvents(registry);
  }

  private HeroBountyHunterEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    registry.require(BattleCycle.class).reset.on("bounty_hunter", 0, this::reset);
    registry
        .require(BattleLogEvents.class)
        .combat
        .on("bounty_hunter", 0, this::combat, "damage", "gold");
    registry.require(BattleCycle.class).afterActions.on("bounty_hunter", 0, this::afterActions);
  }

  // Keep successful autocast changes and independently observed passives
  // out of the spell/item cast ledger. Orders alone are never rendered.
  private record Transfer(int time, int target, int amount) {}

  private record Strike(int time, int source, int target, int type) {}

  private final List<Transfer> transfers = new ArrayList<>();
  private final List<Strike> strikes = new ArrayList<>();

  private void reset() {
    transfers.clear();
    strikes.clear();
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
    if (game.active() && e.hasValue()) {
      if (type.equals("gold")
          && e.hasGoldReason()
          && e.getGoldReason() == 19
          && transfers.size() < 128
          && rules.enabled("bounty_hunter_jinada"))
        transfers.add(new Transfer(input.logTime(e), input.slot(target), e.getValue()));
      if (type.equals("damage")
          && realActor
          && realTarget
          && e.getValue() > 0
          && strikes.size() < 1024) {
        int kind =
            k == null && e.hasDamageCategory() && e.getDamageCategory() == 1
                ? 2
                : "bounty_hunter_shuriken_toss".equals(k) && e.isAttackerHasScepter() ? 3 : 0;
        if (kind != 0)
          strikes.add(new Strike(input.logTime(e), input.slot(actor), input.slot(target), kind));
      }
    }
  }

  private void afterActions(int tick) throws IOException {
    // A 7.42 Jinada proc on a hero has paired, opposite gold transfers.
    // Require the learned button and a same-tick hit on that exact hero.
    // Multiple simultaneous equal payments are left unresolved.
    for (Transfer gain : transfers) {
      if (gain.time < 0 || gain.amount <= 0 || gain.target < 0) continue;
      int payments = 0;
      for (Transfer peer : transfers)
        if (peer.time == gain.time && peer.amount == gain.amount) payments++;
      if (payments != 1) continue;
      Entity hero = game.hero(gain.target);
      Entity button = hero == null ? null : input.findButton(hero, "bounty_hunter_jinada");
      if (button == null || integer(n(button, "m_iLevel"), 0) <= 0) continue;
      int victim = -1;
      for (Transfer loss : transfers)
        if (loss.time == gain.time
            && loss.amount == -gain.amount
            && loss.target >= 0
            && loss.target != gain.target) {
          if (victim != -1) {
            victim = -1;
            break;
          }
          victim = loss.target;
        }
      if (victim < 0) continue;
      int kind = 0;
      for (Strike hit : strikes)
        if (hit.time == gain.time && hit.source == gain.target && hit.target == victim) {
          if (kind > 0 && kind != hit.type) {
            kind = 0;
            break;
          }
          kind = hit.type;
        }
      if (kind != 0)
        journal.add(
            journal.actions,
            gain.time,
            journal.key("bounty_hunter_jinada"),
            gain.target,
            handle(hero),
            handle(button),
            kind,
            victim,
            tick,
            gain.amount);
    }
    transfers.clear();
    strikes.clear();
  }
}
