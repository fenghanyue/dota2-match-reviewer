package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class HeroFacelessVoidParametersTest {
  public static void main(String[] args) {
    assert "faceless_void".equals(BattleCatalog.innateOwner("faceless_void_distortion_field"));
    {
      int[] expected = {0, 0, 500, 500, 500, 500, 500, 500, 500, 500, 500, 500};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("faceless_void_chronosphere", level) == expected[level + 1]
            : "faceless_void_chronosphere radius level " + level;
    }
    assert BattleCatalog.radiusBonus("faceless_void_chronosphere", java.util.Set.of()) == 0;
    assert BattleCatalog.radiusBonus(
            "faceless_void_chronosphere", java.util.Set.of("special_bonus_unique_faceless_void_2"))
        == 125;
    var panel = BattleProviders.panel("faceless_void");
    assert !panel.selectUltimate("faceless_void_time_walk", 5, false);
    assert panel.readiness("faceless_void_time_walk", 1, 0, false, null, null, 80, 80) == null;
    {
      String key = "faceless_void_chronosphere";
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
