package io.github.fenghanyue.dotareplay;

final class HeroHoodwinkReplayTest {
  public static void main(String[] args) throws Exception {
    var rules = new BattleRules("dota_v7055");
    assert "hoodwink_acorn_shot".equals(rules.linear("hoodwink_acorn_shot_tracking"));
  }
}
