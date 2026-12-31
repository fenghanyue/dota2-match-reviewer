package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class HeroMedusaParametersTest {
  public static void main(String[] args) {
    {
      int[] expected = {0, 0, 150, 150, 150, 150, 150, 150, 150, 150, 150, 150};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("medusa_gorgon_grasp", level) == expected[level + 1]
            : "medusa_gorgon_grasp radius level " + level;
    }
    assert BattleCatalog.radiusBonus("medusa_gorgon_grasp", java.util.Set.of()) == 0;
    assert BattleCatalog.radiusBonus(
            "medusa_gorgon_grasp",
            java.util.Set.of("special_bonus_unique_medusa_gorgons_grasp_radius"))
        == 50;
    assert "medusa".equals(BattleCatalog.innateOwner("medusa_mana_shield"));
    var panel = BattleProviders.panel("medusa");
    assert !panel.selectUltimate("medusa_split_shot", 5, false);
    assert panel.readiness("medusa_split_shot", 1, 0, false, null, null, 80, 80) == null;
    {
      String key = "medusa_stone_gaze";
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
