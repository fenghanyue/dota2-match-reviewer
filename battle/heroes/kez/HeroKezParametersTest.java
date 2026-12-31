package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class HeroKezParametersTest {
  public static void main(String[] args) {
    assert "kez".equals(BattleCatalog.innateOwner("kez_switch_weapons"));
    {
      int[] expected = {0, 0, 425, 425, 425, 425, 425, 425, 425, 425, 425, 425};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("kez_raptor_dance", level) == expected[level + 1]
            : "kez_raptor_dance radius level " + level;
    }
    assert BattleCatalog.radiusBonus("kez_raptor_dance", java.util.Set.of()) == 0;
    assert BattleCatalog.radiusBonus(
            "kez_raptor_dance", java.util.Set.of("special_bonus_unique_kez_raptor_dance_radius"))
        == 50;
    var panel = BattleProviders.panel("kez");
    assert !panel.selectUltimate("kez_echo_slash", 5, false);
    assert panel.readiness("kez_echo_slash", 1, 0, false, null, null, 80, 80) == null;
    {
      String key = "kez_raptor_dance";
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
    {
      String key = "kez_ravens_veil";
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
