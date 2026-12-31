package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class HeroDrowRangerParametersTest {
  public static void main(String[] args) {
    {
      int[] expected = {0, 0, 1750, 1750, 1750, 1750, 1750, 1750, 1750, 1750, 1750, 1750};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.channel("drow_ranger_multishot", level) == expected[level + 1]
            : "drow_ranger_multishot channel level " + level;
    }
    assert "drow_ranger".equals(BattleCatalog.innateOwner("drow_ranger_trueshot"));
    var panel = BattleProviders.panel("drow_ranger");
    assert !panel.selectUltimate("drow_ranger_frost_arrows", 5, false);
    assert panel.readiness("drow_ranger_frost_arrows", 1, 0, false, null, null, 80, 80) == null;
    {
      String key = "drow_ranger_marksmanship";
      assert panel.selectUltimate(key, 4, false);
      assert panel.selectUltimate(key, 5, true);
      assert !panel.selectUltimate(key, 4, true);
      assert panel.readiness(key, -1, 0, false, null, null, 80, 80) == null;
      assert "unlearned".equals(panel.readiness(key, 0, 0, false, null, null, 80, 80));
      assert "ready".equals(panel.readiness(key, 1, 5, true, 0, 10, 0, 80));
      assert "ready".equals(panel.readiness(key, 1, null, false, null, null, null, null));
    }
  }
}
