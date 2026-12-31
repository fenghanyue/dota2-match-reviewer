package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;
import static io.github.fenghanyue.dotareplay.ReplayPackets.log;

import java.util.*;

final class ReplayPurchasesTest {
  public static void main(String[] args) throws Exception {
    var sample = new BattleTestFeed();
    sample.roster.heroNames[2] = "actor";
    sample.roster.heroNames[0] = "receiver";
    sample.clock.startTime = 200;
    sample.clock.endTime = 220;
    var report = new ReplayReport(sample.clock, sample.roster, ReplayProfile.OFF);
    var activations = new ArrayList<String>();
    report.onPurchase(activations::add);
    var objectives = new ReplayObjectives();
    for (String name : List.of("item_fixture", "item_", "bad<", "item_fixture")) {
      var purchase =
          log(
              "PURCHASE",
              202,
              Map.of("Value", 99, "ValueName", name, "TargetName", "npc_dota_hero_actor"));
      sample.combat.combat(31, purchase, null, objectives, report);
    }
    assert activations.equals(List.of("item_fixture", "item_fixture"));
    var hit =
        log(
            "DAMAGE",
            204,
            Map.of(
                "AttackerName",
                "npc_dota_unit",
                "TargetName",
                "npc_dota_hero_receiver",
                "TargetHero",
                true,
                "AttackerIllusion",
                true,
                "DamageSourceName",
                "npc_dota_hero_actor",
                "Value",
                22));
    sample.combat.combat(41, hit, null, objectives, report);
    sample.combat.combat(39, hit, null, objectives, report);
    assert sample.combat.events.isEmpty();
    report.prepareReport();
    assert report.purchases.size() == 2
        && Arrays.equals(report.purchases.get(0), a(31, 2d, 2, "fixture"));
    assert report.extraDamage.size() == 2;
    assert Arrays.equals(
        report.extraDamage.get(0), a(39, 4d, 2, 0, null, 22, "npc_dota_unit", true, null));
    assert report.extraDamage.get(1)[0].equals(41);
    System.out.println(
        "OK purchase name indices, repeat purchases, player ownership and report-only damage");
  }
}
