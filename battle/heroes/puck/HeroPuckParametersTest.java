package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class HeroPuckParametersTest {
  public static void main(String[] args) {
    {
      int[] expected = {0, 0, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("puck_waning_rift", level) == expected[level + 1]
            : "puck_waning_rift radius level " + level;
    }
    assert BattleCatalog.radiusBonus("puck_waning_rift", java.util.Set.of()) == 0;
    assert BattleCatalog.radiusBonus(
            "puck_waning_rift", java.util.Set.of("special_bonus_unique_puck_rift_radius"))
        == 350;
    {
      int[] expected = {0, 0, 1000, 1750, 2500, 3250, 0, 0, 0, 0, 0, 0};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.channel("puck_phase_shift", level) == expected[level + 1]
            : "puck_phase_shift channel level " + level;
    }
    assert "puck".equals(BattleCatalog.innateOwner("puck_puckish"));
    var panel = BattleProviders.panel("puck");
    assert !panel.selectUltimate("puck_illusory_orb", 5, false);
    assert panel.readiness("puck_illusory_orb", 1, 0, false, null, null, 80, 80) == null;
    {
      String key = "puck_dream_coil";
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
