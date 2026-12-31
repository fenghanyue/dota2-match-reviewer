package io.github.fenghanyue.dotareplay;

final class HeroPhantomAssassinReplayTest {
  public static void main(String[] args) throws Exception {
    assert BattleCatalog.passiveUltimates().contains("phantom_assassin_coup_de_grace");
    {
      String passive = "phantom_assassin_coup_de_grace";
      assert BattleCatalog.passiveUltimates().contains(passive);
      assert "unlearned".equals(ReplayAbilities.ultimateState(passive, 0, 0, false, 0, 0, 0, 0));
      assert "ready".equals(ReplayAbilities.ultimateState(passive, 1, 8, true, 0, 10, 0, 100));
    }
  }
}
