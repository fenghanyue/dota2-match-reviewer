package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class HeroLeshracParametersTest {
  public static void main(String[] args) {
    {
      int[] expected = {0, 0, 150, 170, 190, 210, 0, 0, 0, 0, 0, 0};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("leshrac_split_earth", level) == expected[level + 1]
            : "leshrac_split_earth radius level " + level;
    }
    assert "leshrac".equals(BattleCatalog.innateOwner("leshrac_defilement"));
    var panel = BattleProviders.panel("leshrac");
    assert !panel.selectUltimate("leshrac_split_earth", 5, false);
    assert panel.readiness("leshrac_split_earth", 1, 0, false, null, null, 80, 80) == null;
    {
      String key = "leshrac_pulse_nova";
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
