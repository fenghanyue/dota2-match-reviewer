package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class HeroFurionParametersTest {
  public static void main(String[] args) {
    {
      int[] expected = {0, 0, 150, 225, 300, 375, 0, 0, 0, 0, 0, 0};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("furion_force_of_nature", level) == expected[level + 1]
            : "furion_force_of_nature radius level " + level;
    }
    assert BattleCatalog.radiusBonus("furion_force_of_nature", java.util.Set.of()) == 0;
    assert BattleCatalog.radiusBonus(
            "furion_force_of_nature",
            java.util.Set.of("special_bonus_unique_furion_force_of_nature_treants"))
        == 50;
    assert "furion".equals(BattleCatalog.innateOwner("furion_spirit_of_the_forest"));
    var panel = BattleProviders.panel("furion");
    assert !panel.selectUltimate("furion_sprout", 5, false);
    assert panel.readiness("furion_sprout", 1, 0, false, null, null, 80, 80) == null;
    {
      String key = "furion_wrath_of_nature";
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
