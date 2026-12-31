package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class HeroDeathProphetParametersTest {
  public static void main(String[] args) {
    {
      int[] expected = {0, 0, 450, 450, 450, 450, 450, 450, 450, 450, 450, 450};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("death_prophet_silence", level) == expected[level + 1]
            : "death_prophet_silence radius level " + level;
    }
    assert BattleCatalog.radiusBonus("death_prophet_silence", java.util.Set.of()) == 0;
    assert BattleCatalog.radiusBonus(
            "death_prophet_silence",
            java.util.Set.of("special_bonus_unique_death_prophet_silence_aoe"))
        == 125;
    assert "death_prophet".equals(BattleCatalog.innateOwner("death_prophet_witchcraft"));
    var panel = BattleProviders.panel("death_prophet");
    assert !panel.selectUltimate("death_prophet_carrion_swarm", 5, false);
    assert panel.readiness("death_prophet_carrion_swarm", 1, 0, false, null, null, 80, 80) == null;
    {
      String key = "death_prophet_exorcism";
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
