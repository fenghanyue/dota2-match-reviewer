package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class HeroWarlockParametersTest {
  public static void main(String[] args) {
    {
      int[] expected = {0, 0, 575, 600, 625, 650, 0, 0, 0, 0, 0, 0};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("warlock_upheaval", level) == expected[level + 1]
            : "warlock_upheaval radius level " + level;
    }
    {
      int[] expected = {0, 0, 10000, 12000, 14000, 16000, 0, 0, 0, 0, 0, 0};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.channel("warlock_upheaval", level) == expected[level + 1]
            : "warlock_upheaval channel level " + level;
    }
    assert "warlock".equals(BattleCatalog.innateOwner("warlock_eldritch_summoning"));
    {
      int[] expected = {0, 0, 600, 600, 600, 600, 600, 600, 600, 600, 600, 600};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("warlock_rain_of_chaos", level) == expected[level + 1]
            : "warlock_rain_of_chaos radius level " + level;
    }
    var panel = BattleProviders.panel("warlock");
    assert !panel.selectUltimate("warlock_fatal_bonds", 5, false);
    assert panel.readiness("warlock_fatal_bonds", 1, 0, false, null, null, 80, 80) == null;
    {
      String key = "warlock_rain_of_chaos";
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
