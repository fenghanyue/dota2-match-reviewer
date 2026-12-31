package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;
import static io.github.fenghanyue.dotareplay.ReplayPackets.log;

import java.util.*;

final class ReplayCombatTest {
  public static void main(String[] args) throws Exception {
    var packets = new ReplayPackets();
    packets.table("CombatLogNames", "test_first", "test_second", "modifier_ignored");
    var clock = new ReplayClock();
    clock.startTime = 100;
    clock.endTime = 110;
    var roster = new ReplayRoster();
    roster.heroNames[1] = "alpha";
    roster.heroNames[3] = "bravo";
    var report = new ReplayReport(clock, roster, ReplayProfile.OFF);
    var objectives = new ReplayObjectives();
    var combat = new ReplayCombat(packets.raw, clock, ReplayProfile.OFF);
    Map<String, Object> hit = new HashMap<>();
    hit.put("AttackerName", "npc_dota_hero_alpha");
    hit.put("AttackerHero", true);
    hit.put("TargetName", "npc_dota_hero_bravo");
    hit.put("TargetHero", true);
    hit.put("Value", 32);
    hit.put("DamageCategory", 2);
    hit.put("InflictorName", "test_first");
    hit.put("InflictorIsStolenAbility", true);
    hit.put("VisibleRadiant", true);
    hit.put("VisibleDire", false);
    for (float time : new float[] {Float.NaN, 99, 100, 110.099f, 110.101f})
      combat.combat(50, log("DAMAGE", time, hit), null, objectives, report);
    hit.put("TargetIllusion", true);
    combat.combat(51, log("DAMAGE", 101, hit), null, objectives, report);
    hit.remove("TargetIllusion");
    hit.put("InflictorName", "modifier_stunned");
    hit.put("ModifierAbility", 1);
    hit.put("HiddenModifier", true);
    combat.combat(52, log("MODIFIER_ADD", 100, hit), null, objectives, report);
    hit.put("HiddenModifier", false);
    combat.combat(53, log("MODIFIER_ADD", 10, hit), null, objectives, report);
    combat.combat(54, log("MODIFIER_ADD", 9.99f, hit), null, objectives, report);
    var accepted = combat.finish(report);
    assert accepted.size() == 3 : accepted.size();
    assert Arrays.equals(
        (Object[]) accepted.get(0),
        a(50, 0d, "damage", "alpha", "bravo", "test_first", 32, null, null, null, 13, true, 2));
    assert ((Object[]) accepted.get(1))[1].equals(10.099);
    assert Arrays.equals(
        (Object[]) accepted.get(2),
        a(
            53,
            -90d,
            "modifier_add",
            "alpha",
            "bravo",
            "modifier_stunned",
            32,
            null,
            false,
            "test_second",
            13,
            true));
    report.prepareReport();
    assert report.extraDamage.size() == 1;
    assert Arrays.equals(
        report.extraDamage.get(0), a(50, -1d, 1, 3, "test_first", 32, "alpha", false, 2));
    System.out.println(
        "OK horn and final event edges, stolen flag, visibility, hidden and pre-existing states");
  }
}
