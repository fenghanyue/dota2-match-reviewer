package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class HeroDisruptorParametersTest {
  public static void main(String[] args) {
    {
      int[] expected = {0, 0, 350, 350, 350, 350, 350, 350, 350, 350, 350, 350};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("disruptor_kinetic_field", level) == expected[level + 1]
            : "disruptor_kinetic_field radius level " + level;
    }
    assert "disruptor".equals(BattleCatalog.innateOwner("disruptor_electromagnetic_repulsion"));
    {
      int[] expected = {0, 0, 550, 550, 550, 550, 550, 550, 550, 550, 550, 550};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("disruptor_static_storm", level) == expected[level + 1]
            : "disruptor_static_storm radius level " + level;
    }
    assert BattleCatalog.radiusBonus("disruptor_static_storm", java.util.Set.of()) == 0;
    assert BattleCatalog.radiusBonus(
            "disruptor_static_storm", java.util.Set.of("special_bonus_unique_disruptor_8"))
        == 75;
    var panel = BattleProviders.panel("disruptor");
    assert !panel.selectUltimate("disruptor_thunder_strike", 5, false);
    assert panel.readiness("disruptor_thunder_strike", 1, 0, false, null, null, 80, 80) == null;
    {
      String key = "disruptor_static_storm";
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
