package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class HeroOracleParametersTest {
  public static void main(String[] args) {
    {
      int[] expected = {0, 0, 350, 350, 350, 350, 350, 350, 350, 350, 350, 350};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("oracle_fortunes_end", level) == expected[level + 1]
            : "oracle_fortunes_end radius level " + level;
    }
    assert BattleCatalog.radiusBonus("oracle_fortunes_end", java.util.Set.of()) == 0;
    assert BattleCatalog.radiusBonus(
            "oracle_fortunes_end", java.util.Set.of("special_bonus_unique_oracle_3"))
        == 100;
    {
      int[] expected = {0, 0, 650, 650, 650, 650, 650, 650, 650, 650, 650, 650};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("oracle_rain_of_destiny", level) == expected[level + 1]
            : "oracle_rain_of_destiny radius level " + level;
    }
    assert "oracle".equals(BattleCatalog.innateOwner("oracle_prognosticate"));
    var panel = BattleProviders.panel("oracle");
    assert !panel.selectUltimate("oracle_fortunes_end", 5, false);
    assert panel.readiness("oracle_fortunes_end", 1, 0, false, null, null, 80, 80) == null;
    {
      String key = "oracle_false_promise";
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
