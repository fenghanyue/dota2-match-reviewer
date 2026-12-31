package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class HeroTinkerParametersTest {
  public static void main(String[] args) {
    {
      int[] expected = {0, 0, 900, 900, 900, 900, 900, 900, 900, 900, 900, 900};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("tinker_march_of_the_machines", level) == expected[level + 1]
            : "tinker_march_of_the_machines radius level " + level;
    }
    {
      int[] expected = {0, 0, 250, 250, 250, 250, 250, 250, 250, 250, 250, 250};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("tinker_deploy_turrets", level) == expected[level + 1]
            : "tinker_deploy_turrets radius level " + level;
    }
    {
      int[] expected = {0, 0, 2750, 2000, 1250, 0, 0, 0, 0, 0, 0, 0};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.channel("tinker_rearm", level) == expected[level + 1]
            : "tinker_rearm channel level " + level;
    }
    assert "tinker".equals(BattleCatalog.innateOwner("tinker_eureka"));
    var panel = BattleProviders.panel("tinker");
    assert !panel.selectUltimate("tinker_laser", 5, false);
    assert panel.readiness("tinker_laser", 1, 0, false, null, null, 80, 80) == null;
    {
      String key = "tinker_rearm";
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
