package io.github.fenghanyue.dotareplay;

final class HeroDarkWillowReplayTest {
  public static void main(String[] args) throws Exception {
    var rules = new BattleRules("dota_v7055");
    String wisp = "dark_willow_willowisp_base_attack";
    assert rules.attack("dark_willow_bedlam", wisp, 1500);
    assert rules.attack("dark_willow_bedlam", "dw_2021_willow_wisp_bedlam_projectile", 1500);
    assert !rules.attack(
        "dark_willow_bedlam", "dw_2021_willow_wisp_bedlam_projectile_impact", 1500);
    assert !rules.attack("dark_willow_bedlam", wisp, 1400);
    assert !rules.attack("dark_willow_bedlam", "dark_willow_base_attack", 1500);
    assert !rules.attack("dark_willow_terrorize", wisp, 1500);
    assert !rules.attack(null, wisp, 1500);
    assert !new BattleRules("unknown").attack("dark_willow_bedlam", wisp, 1500);
  }
}
