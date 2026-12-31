package io.github.fenghanyue.dotareplay;

final class ReplayLaneUnitsTest {
  public static void main(String[] args) {
    assert BattleCreeps.kind(
            "CDOTA_BaseNPC_Creep_Lane", "npc_dota_creep_badguys_flagbearer_upgraded_mega", 3, false)
        == 2;

    String lane = "CDOTA_BaseNPC_Creep_Lane";
    assert BattleCreeps.kind(lane, "npc_dota_creep_badguys_melee", 3, false) == 0;
    assert BattleCreeps.kind(lane, "npc_dota_creep_goodguys_ranged", 2, false) == 1;
    assert BattleCreeps.kind(lane, "npc_dota_creep_goodguys_ranged", 4, false) == -1;
    assert BattleCreeps.kind(lane, "unknown", 2, false) == -1;
    assert BattleCreeps.kind("CDOTA_BaseNPC_Creep_Siege", "siege", 2, false) == 3;
    assert BattleRules.targetMatches("npc_dota_creep_badguys_melee", "npc_dota_creep_lane", 3);
    assert !BattleRules.targetMatches("npc_dota_creep_badguys_melee", "npc_dota_creep_lane", 2);
    System.out.println("OK lane classes, upgrades, team and log source");
  }
}
