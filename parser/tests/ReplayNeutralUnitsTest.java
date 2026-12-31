package io.github.fenghanyue.dotareplay;

final class ReplayNeutralUnitsTest {
  public static void main(String[] args) {
    assert BattleCreeps.kind(
            "CDOTA_BaseNPC_Creep_Neutral", "npc_dota_neutral_black_dragon", 2, true)
        < 0;
    assert BattleCreeps.kind(
            "CDOTA_BaseNPC_Creep_Neutral", "npc_dota_neutral_black_dragon", 4, true)
        == 5;

    assert BattleCreeps.kind("CDOTA_BaseNPC_Creep_Neutral", "npc_dota_neutral_kobold", 4, false)
        == 4;
    assert BattleCreeps.kind(
            "CDOTA_BaseNPC_Creep_Neutral", "npc_dota_dark_troll_warlord_skeleton_warrior", 4, false)
        == 4;
    assert BattleCreeps.kind("CDOTA_Unit_Roshan", "npc_dota_roshan", 4, false) == 6;
    assert BattleCreeps.kind("CDOTA_Unit_Miniboss", "npc_dota_miniboss", 4, false) == 7;
    assert BattleCreeps.kind("CDOTA_Unit_Roshan", null, 4, false) == -1;
    assert BattleCreeps.kind("CDOTA_BaseNPC_Creep_Neutral", "npc_dota_other_unit", 4, false) == -1;
    System.out.println("OK wild, ancient, miniboss and team boundaries");
  }
}
