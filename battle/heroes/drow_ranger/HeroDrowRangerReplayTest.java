package io.github.fenghanyue.dotareplay;

final class HeroDrowRangerReplayTest {
  public static void main(String[] args) throws Exception {
    {
      String passive = "drow_ranger_marksmanship";
      assert BattleCatalog.passiveUltimates().contains(passive);
      assert "unlearned".equals(ReplayAbilities.ultimateState(passive, 0, 0, false, 0, 0, 0, 0));
      assert "ready".equals(ReplayAbilities.ultimateState(passive, 1, 8, true, 0, 10, 0, 100));
    }
  }
}
