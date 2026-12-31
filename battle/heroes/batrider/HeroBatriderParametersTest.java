package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class HeroBatriderParametersTest {
  public static void main(String[] args) {
    {
      int[] expected = {0, 0, 375, 375, 375, 375, 375, 375, 375, 375, 375, 375};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("batrider_sticky_napalm", level) == expected[level + 1]
            : "batrider_sticky_napalm radius level " + level;
    }
    {
      int[] expected = {0, 0, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("batrider_flamebreak", level) == expected[level + 1]
            : "batrider_flamebreak radius level " + level;
    }
    assert "batrider".equals(BattleCatalog.innateOwner("batrider_smoldering_resin"));
    var panel = BattleProviders.panel("batrider");
    assert !panel.selectUltimate("batrider_sticky_napalm", 5, false);
    assert panel.readiness("batrider_sticky_napalm", 1, 0, false, null, null, 80, 80) == null;
    {
      String key = "batrider_flaming_lasso";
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
