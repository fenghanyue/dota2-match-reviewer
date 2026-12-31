package io.github.fenghanyue.dotareplay;

final class HeroAxeReplayTest {
  public static void main(String[] args) throws Exception {
    String ultimate = "axe_culling_blade";
    assert "unlearned"
        .equals(ReplayAbilities.ultimateState(ultimate, 0, 0, false, null, null, 100, 75));
    assert "cooldown"
        .equals(ReplayAbilities.ultimateState(ultimate, 1, 0.1, false, null, null, 74, 75));
    assert "cooldown"
        .equals(ReplayAbilities.ultimateState(ultimate, 1, 0, true, null, null, 75, 75));
    assert "mana"
        .equals(ReplayAbilities.ultimateState(ultimate, 1, 0, false, null, null, 74.9, 75));
    assert "ready".equals(ReplayAbilities.ultimateState(ultimate, 1, 0, false, null, null, 75, 75));
    assert ReplayAbilities.ultimateState(ultimate, 1, null, false, null, null, 100, 75) == null;
    assert ReplayAbilities.ultimateState(ultimate, 1, 0, false, null, null, null, 75) == null;
    assert ReplayAbilities.ultimateState(ultimate, 1, 0, false, null, null, 100, null) == null;
    assert ReplayAbilities.ultimateState("axe_battle_hunger", 1, 0, false, null, null, 100, 50)
        == null;
  }
}
