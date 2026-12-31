package io.github.fenghanyue.dotareplay;

final class HeroPudgeReplayTest {
  public static void main(String[] args) throws Exception {
    assert "modifier_pudge_dismember".equals(BattleRules.channelModifier("pudge_dismember"));
    assert BattleRules.channelModifier("unknown_channel") == null;
    assert BattleRules.pullMotion("pudge_dismember", "modifier_pudge_dismember_pull");
    assert !BattleRules.pullMotion("pudge_dismember", "modifier_pudge_dismember");
  }
}
