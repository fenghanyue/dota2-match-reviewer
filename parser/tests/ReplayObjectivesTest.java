package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.util.*;

final class ReplayObjectivesTest {
  public static void main(String[] args) throws Exception {
    var objectives = new ReplayObjectives();
    var clock = new ReplayClock();
    clock.startTime = 100;
    clock.endTime = 101;
    var roster = new ReplayRoster();
    roster.heroNames[2] = "alpha";
    roster.heroNames[3] = "bravo";
    roster.heroNames[4] = "bravo";
    for (float stamp : new float[] {99.99f, 101f, 100f, 101.01f}) {
      var entry = ReplayPackets.log("DEATH", stamp, Map.of("AttackerTeam", 2));
      assert objectives.death(77, entry, "death", "alpha", "npc_dota_roshan", true);
      assert !objectives.death(77, entry, "damage", "alpha", "npc_dota_roshan", true);
    }
    var other = ReplayPackets.log("DEATH", 101f, Map.of("AttackerTeam", 4));
    assert objectives.death(78, other, "death", "bravo", "npc_dota_badguys_melee_rax_mid", true);
    assert objectives.death(79, other, "death", "alpha", "npc_dota_roshan", false);
    assert !objectives.death(80, other, "death", "other", "npc_dota_badguys_tower3_top", false);
    assert objectives.flush(81, 1) == -1;
    objectives.finish(clock, roster);
    assert objectives.objectives.size() == 4;
    assert Arrays.equals(objectives.objectives.get(0), a(77, 0d, "roshan", 2, 2));
    assert Arrays.equals(objectives.objectives.get(1), a(77, 1d, "roshan", 2, 2));
    assert Arrays.equals(
        objectives.objectives.get(2), a(78, 1d, "barracks", -1, "npc_dota_badguys_melee_rax_mid"));
    assert Arrays.equals(objectives.objectives.get(3), a(79, 1d, "roshan", -1, 0));
    System.out.println(
        "OK objective interval, ambiguous actors, nonheroes and simultaneous event sequence");
  }
}
