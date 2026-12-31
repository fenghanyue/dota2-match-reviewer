package io.github.fenghanyue.dotareplay;

final class HeroBroodmotherReplayTest {
  public static void main(String[] args) throws Exception {
    var rules = new BattleRules("dota_v7055");
    assert !BattleRules.mapObject(
        "broodmother_spin_web", "npc_dota_broodmother_spiderling", "modifier_broodmother_spin_web");
    assert "broodmother_spin_web"
        .equals(rules.summon("npc_dota_broodmother_web", "npc_dota_broodmother_web"));
  }
}
