package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class HeroMeepoParametersTest {
  public static void main(String[] args) {
    {
      int[] expected = {0, 0, 220, 220, 220, 220, 220, 220, 220, 220, 220, 220};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("meepo_earthbind", level) == expected[level + 1]
            : "meepo_earthbind radius level " + level;
    }
    assert "meepo".equals(BattleCatalog.innateOwner("meepo_geomancy"));
    {
      int[] expected = {0, 0, 200, 200, 200, 200, 200, 200, 200, 200, 200, 200};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("meepo_fling_release", level) == expected[level + 1]
            : "meepo_fling_release radius level " + level;
    }
    var panel = BattleProviders.panel("meepo");
    assert !panel.selectUltimate("meepo_earthbind", 5, false);
    assert panel.readiness("meepo_earthbind", 1, 0, false, null, null, 80, 80) == null;
    {
      String key = "meepo_divided_we_stand";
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
