package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class HeroBroodmotherParametersTest {
  public static void main(String[] args) {
    {
      int[] expected = {0, 0, 1200, 1200, 1200, 1200, 1200, 1200, 1200, 1200, 1200, 1200};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("broodmother_spin_web", level) == expected[level + 1]
            : "broodmother_spin_web radius level " + level;
    }
    assert "broodmother".equals(BattleCatalog.innateOwner("broodmother_spiders_milk"));
    var panel = BattleProviders.panel("broodmother");
    assert !panel.selectUltimate("broodmother_insatiable_hunger", 5, false);
    assert panel.readiness("broodmother_insatiable_hunger", 1, 0, false, null, null, 80, 80)
        == null;
    {
      String key = "broodmother_spawn_spiderlings";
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
