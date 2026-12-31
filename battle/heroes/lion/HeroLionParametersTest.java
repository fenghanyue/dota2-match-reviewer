package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class HeroLionParametersTest {
  public static void main(String[] args) {
    {
      int[] expected = {0, 0, 5100, 5100, 5100, 5100, 5100, 5100, 5100, 5100, 5100, 5100};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.channel("lion_mana_drain", level) == expected[level + 1]
            : "lion_mana_drain channel level " + level;
    }
    assert "lion".equals(BattleCatalog.innateOwner("lion_to_hell_and_back"));
    var panel = BattleProviders.panel("lion");
    assert !panel.selectUltimate("lion_impale", 5, false);
    assert panel.readiness("lion_impale", 1, 0, false, null, null, 80, 80) == null;
    {
      String key = "lion_finger_of_death";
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
