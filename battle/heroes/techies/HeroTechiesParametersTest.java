package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class HeroTechiesParametersTest {
  public static void main(String[] args) {
    {
      int[] expected = {0, 0, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("techies_suicide", level) == expected[level + 1]
            : "techies_suicide radius level " + level;
    }
    assert "techies".equals(BattleCatalog.innateOwner("techies_mutually_assured_destruction"));
    {
      int[] expected = {0, 0, 500, 500, 500, 500, 500, 500, 500, 500, 500, 500};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("techies_land_mines", level) == expected[level + 1]
            : "techies_land_mines radius level " + level;
    }
    var panel = BattleProviders.panel("techies");
    assert !panel.selectUltimate("techies_sticky_bomb", 5, false);
    assert panel.readiness("techies_sticky_bomb", 1, 0, false, null, null, 80, 80) == null;
    {
      String key = "techies_land_mines";
      assert panel.selectUltimate(key, 4, false);
      assert panel.selectUltimate(key, 5, true);
      assert !panel.selectUltimate(key, 4, true);
      assert panel.readiness(key, -1, 0, false, null, null, 80, 80) == null;
      assert "unlearned".equals(panel.readiness(key, 0, 0, false, null, null, 80, 80));
      assert "ready".equals(panel.readiness(key, 1, 0, false, null, null, 80, 80));
      assert "mana".equals(panel.readiness(key, 1, 0, false, null, null, 79.99f, 80));
      assert "ready".equals(panel.readiness(key, 1, 0, false, null, null, null, 0));
      assert "cooldown".equals(panel.readiness(key, 1, 0.001f, false, null, null, 80, 80));
      assert "cooldown".equals(panel.readiness(key, 1, 0, false, 0, 0.01f, 80, 80));
      assert "cooldown".equals(panel.readiness(key, 1, 0, true, null, null, 80, 80));
      assert panel.readiness(key, 1, Float.NaN, false, null, null, 80, 80) == null;
    }
  }
}
