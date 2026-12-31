package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class HeroKeeperOfTheLightParametersTest {
  public static void main(String[] args) {
    {
      int[] expected = {0, 0, 3000, 3000, 3000, 3000, 3000, 3000, 3000, 3000, 3000, 3000};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.channel("keeper_of_the_light_illuminate", level) == expected[level + 1]
            : "keeper_of_the_light_illuminate channel level " + level;
    }
    {
      int[] expected = {0, 0, 425, 450, 475, 500, 0, 0, 0, 0, 0, 0};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("keeper_of_the_light_blinding_light", level)
                == expected[level + 1]
            : "keeper_of_the_light_blinding_light radius level " + level;
    }
    {
      int[] expected = {0, 0, 725, 725, 725, 725, 725, 725, 725, 725, 725, 725};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("keeper_of_the_light_will_o_wisp", level) == expected[level + 1]
            : "keeper_of_the_light_will_o_wisp radius level " + level;
    }
    assert "keeper_of_the_light"
        .equals(BattleCatalog.innateOwner("keeper_of_the_light_bright_speed"));
    var panel = BattleProviders.panel("keeper_of_the_light");
    assert !panel.selectUltimate("keeper_of_the_light_illuminate", 5, false);
    assert panel.readiness("keeper_of_the_light_illuminate", 1, 0, false, null, null, 80, 80)
        == null;
    {
      String key = "keeper_of_the_light_spirit_form";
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
