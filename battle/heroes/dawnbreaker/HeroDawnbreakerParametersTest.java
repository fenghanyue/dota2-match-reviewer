package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class HeroDawnbreakerParametersTest {
  public static void main(String[] args) {
    assert "dawnbreaker".equals(BattleCatalog.innateOwner("dawnbreaker_break_of_dawn"));
    {
      int[] expected = {0, 0, 1700, 1700, 1700, 1700, 1700, 1700, 1700, 1700, 1700, 1700};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.channel("dawnbreaker_solar_guardian", level) == expected[level + 1]
            : "dawnbreaker_solar_guardian channel level " + level;
    }
    var panel = BattleProviders.panel("dawnbreaker");
    assert !panel.selectUltimate("dawnbreaker_fire_wreath", 5, false);
    assert panel.readiness("dawnbreaker_fire_wreath", 1, 0, false, null, null, 80, 80) == null;
    {
      String key = "dawnbreaker_solar_guardian";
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
