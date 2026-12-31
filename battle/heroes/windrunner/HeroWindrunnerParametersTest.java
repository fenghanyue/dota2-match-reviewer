package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class HeroWindrunnerParametersTest {
  public static void main(String[] args) {
    {
      int[] expected = {0, 0, 1000, 1000, 1000, 1000, 1000, 1000, 1000, 1000, 1000, 1000};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.channel("windrunner_powershot", level) == expected[level + 1]
            : "windrunner_powershot channel level " + level;
    }
    {
      int[] expected = {0, 0, 900, 900, 900, 900, 900, 900, 900, 900, 900, 900};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("windrunner_gale_force", level) == expected[level + 1]
            : "windrunner_gale_force radius level " + level;
    }
    assert "windrunner".equals(BattleCatalog.innateOwner("windrunner_tailwind"));
    var panel = BattleProviders.panel("windrunner");
    assert !panel.selectUltimate("windrunner_shackleshot", 5, false);
    assert panel.readiness("windrunner_shackleshot", 1, 0, false, null, null, 80, 80) == null;
    {
      String key = "windrunner_focusfire";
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
