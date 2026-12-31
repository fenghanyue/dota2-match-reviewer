package io.github.fenghanyue.dotareplay;

final class HeroMeepoReplayTest {
  public static void main(String[] args) throws Exception {
    {
      String passive = "meepo_divided_we_stand";
      assert BattleCatalog.passiveUltimates().contains(passive);
      assert "unlearned".equals(ReplayAbilities.ultimateState(passive, 0, 0, false, 0, 0, 0, 0));
      assert "ready".equals(ReplayAbilities.ultimateState(passive, 1, 8, true, 0, 10, 0, 100));
    }
  }
}
