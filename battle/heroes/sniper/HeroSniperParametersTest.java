package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class HeroSniperParametersTest {
  public static void main(String[] args) {
    {
      int[] expected = {0, 0, 400, 425, 450, 475, 0, 0, 0, 0, 0, 0};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("sniper_shrapnel", level) == expected[level + 1]
            : "sniper_shrapnel radius level " + level;
    }
    {
      int[] expected = {0, 0, 375, 375, 375, 375, 375, 375, 375, 375, 375, 375};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("sniper_concussive_grenade", level) == expected[level + 1]
            : "sniper_concussive_grenade radius level " + level;
    }
    assert "sniper".equals(BattleCatalog.innateOwner("sniper_keen_scope"));
    var panel = BattleProviders.panel("sniper");
    assert !panel.selectUltimate("sniper_shrapnel", 5, false);
    assert panel.readiness("sniper_shrapnel", 1, 0, false, null, null, 80, 80) == null;
    {
      String key = "sniper_assassinate";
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
