package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class HeroEnchantressParametersTest {
  public static void main(String[] args) {
    {
      int[] expected = {0, 0, 1200, 1200, 1200, 1200, 1200, 1200, 1200, 1200, 1200, 1200};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("enchantress_little_friends", level) == expected[level + 1]
            : "enchantress_little_friends radius level " + level;
    }
    assert "enchantress".equals(BattleCatalog.innateOwner("enchantress_rabblerouser"));
    var panel = BattleProviders.panel("enchantress");
    assert !panel.selectUltimate("enchantress_impetus", 5, false);
    assert panel.readiness("enchantress_impetus", 1, 0, false, null, null, 80, 80) == null;
    {
      String key = "enchantress_untouchable";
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
