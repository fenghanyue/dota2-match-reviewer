package io.github.fenghanyue.dotareplay;

final class HeroMonkeyKingReplayTest {
  public static void main(String[] args) throws Exception {
    var rules = new BattleRules("dota_v7055");
    assert rules.axis("monkey_king_strike", 1100.0004);
    assert !rules.axis("monkey_king_strike_cast", 1100);
    assert !rules.axis("monkey_king_strike_slow_impact", 1100);
    assert !rules.axis("monkey_king_strike", 926.648);
    assert !rules.axis("monkey_king_strike", Double.NaN);
    assert !new BattleRules("unknown").axis("monkey_king_strike", 1100);
  }
}
