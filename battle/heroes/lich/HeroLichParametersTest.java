package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class HeroLichParametersTest {
  public static void main(String[] args) {
    {
      int[] expected = {0, 0, 200, 200, 200, 200, 200, 200, 200, 200, 200, 200};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("lich_frost_nova", level) == expected[level + 1]
            : "lich_frost_nova radius level " + level;
    }
    assert BattleCatalog.radiusBonus("lich_frost_nova", java.util.Set.of()) == 0;
    assert BattleCatalog.radiusBonus(
            "lich_frost_nova", java.util.Set.of("special_bonus_unique_lich_6"))
        == 125;
    {
      int[] expected = {0, 0, 1100, 1400, 1700, 2000, 0, 0, 0, 0, 0, 0};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.channel("lich_sinister_gaze", level) == expected[level + 1]
            : "lich_sinister_gaze channel level " + level;
    }
    {
      int[] expected = {0, 0, 550, 550, 550, 550, 550, 550, 550, 550, 550, 550};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("lich_ice_spire", level) == expected[level + 1]
            : "lich_ice_spire radius level " + level;
    }
    assert "lich".equals(BattleCatalog.innateOwner("lich_death_charge"));
    var panel = BattleProviders.panel("lich");
    assert !panel.selectUltimate("lich_frost_nova", 5, false);
    assert panel.readiness("lich_frost_nova", 1, 0, false, null, null, 80, 80) == null;
    {
      String key = "lich_chain_frost";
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
