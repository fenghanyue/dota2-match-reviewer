package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class HeroSilencerParametersTest {
  public static void main(String[] args) {
    {
      int[] expected = {0, 0, 350, 350, 350, 350, 350, 350, 350, 350, 350, 350};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("silencer_curse_of_the_silent", level) == expected[level + 1]
            : "silencer_curse_of_the_silent radius level " + level;
    }
    assert BattleCatalog.radiusBonus("silencer_curse_of_the_silent", java.util.Set.of()) == 0;
    assert BattleCatalog.radiusBonus(
            "silencer_curse_of_the_silent",
            java.util.Set.of("special_bonus_unique_silencer_arcane_curse_radius"))
        == 200;
    assert "silencer".equals(BattleCatalog.innateOwner("silencer_brain_drain"));
    var panel = BattleProviders.panel("silencer");
    assert !panel.selectUltimate("silencer_curse_of_the_silent", 5, false);
    assert panel.readiness("silencer_curse_of_the_silent", 1, 0, false, null, null, 80, 80) == null;
    {
      String key = "silencer_global_silence";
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
