package io.github.fenghanyue.dotareplay;

final class HeroLionReplayTest {
  public static void main(String[] args) throws Exception {
    var rules = new BattleRules("dota_v7055");
    assert new BattleRules.Width(140, 140).equals(rules.width("lion_impale", 925));
    assert new BattleRules.Width(140, 140).equals(rules.width("lion_impale", 1525));
    assert new BattleRules("unknown").width("lion_impale", 925) == null;
    assert rules.shape("lion_finger_of_death") == BattleRules.BAND;
    assert new BattleRules("unknown").shape("lion_finger_of_death") == 0;
  }
}
