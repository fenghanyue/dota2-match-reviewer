package io.github.fenghanyue.dotareplay;

final class HeroKezReplayTest {
  public static void main(String[] args) throws Exception {
    var rules = new BattleRules("dota_v7055");
    assert rules.binding("kez_sai_afterimage_tracking", 71000, 71000);
    assert !rules.binding("kez_sai_afterimage_buff", 71000, 71000);
    assert !rules.binding("kez_sai_afterimage_tracking", 71000, 71000 + 16384);
    assert !rules.binding("kez_sai_afterimage_tracking", 0, 0);
    assert !rules.binding("kez_sai_afterimage_tracking", 16777215, 16777215);
    assert !new BattleRules("unknown").binding("kez_sai_afterimage_tracking", 71000, 71000);
  }
}
