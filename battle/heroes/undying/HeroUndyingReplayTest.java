package io.github.fenghanyue.dotareplay;

final class HeroUndyingReplayTest {
  public static void main(String[] args) throws Exception {
    var rules = new BattleRules("dota_v7055");
    assert !BattleRules.mapObject(
        "undying_tombstone",
        "npc_dota_unit_undying_zombie",
        "modifier_undying_tombstone_zombie_modifier");
    assert "undying_tombstone"
        .equals(rules.summon("npc_dota_unit_undying_tombstone", "npc_dota_unit_tombstone4"));
  }
}
