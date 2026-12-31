package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class HeroLinaParametersTest {
  public static void main(String[] args) {
    {
      int[] expected = {0, 0, 250, 250, 250, 250, 250, 250, 250, 250, 250, 250};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("lina_light_strike_array", level) == expected[level + 1]
            : "lina_light_strike_array radius level " + level;
    }
    assert "lina".equals(BattleCatalog.innateOwner("lina_slow_burn"));
    var panel = BattleProviders.panel("lina");
    assert !panel.selectUltimate("lina_dragon_slave", 5, false);
    assert panel.readiness("lina_dragon_slave", 1, 0, false, null, null, 80, 80) == null;
    {
      String key = "lina_laguna_blade";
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
