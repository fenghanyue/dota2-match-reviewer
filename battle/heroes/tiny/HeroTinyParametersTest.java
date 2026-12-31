package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class HeroTinyParametersTest {
  public static void main(String[] args) {
    {
      int[] expected = {0, 0, 325, 340, 355, 370, 0, 0, 0, 0, 0, 0};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("tiny_avalanche", level) == expected[level + 1]
            : "tiny_avalanche radius level " + level;
    }
    {
      int[] expected = {0, 0, 275, 275, 275, 275, 275, 275, 275, 275, 275, 275};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("tiny_toss", level) == expected[level + 1]
            : "tiny_toss radius level " + level;
    }
    {
      int[] expected = {0, 0, 2500, 2500, 2500, 2500, 2500, 2500, 2500, 2500, 2500, 2500};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.channel("tiny_tree_channel", level) == expected[level + 1]
            : "tiny_tree_channel channel level " + level;
    }
    assert "tiny".equals(BattleCatalog.innateOwner("tiny_insurmountable"));
    var panel = BattleProviders.panel("tiny");
    assert !panel.selectUltimate("tiny_avalanche", 5, false);
    assert panel.readiness("tiny_avalanche", 1, 0, false, null, null, 80, 80) == null;
    {
      String key = "tiny_grow";
      assert panel.selectUltimate(key, 4, false);
      assert panel.selectUltimate(key, 5, true);
      assert !panel.selectUltimate(key, 4, true);
      assert panel.readiness(key, -1, 0, false, null, null, 80, 80) == null;
      assert "unlearned".equals(panel.readiness(key, 0, 0, false, null, null, 80, 80));
      assert "ready".equals(panel.readiness(key, 1, 5, true, 0, 10, 0, 80));
      assert "ready".equals(panel.readiness(key, 1, null, false, null, null, null, null));
    }
  }
}
