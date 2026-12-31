package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class HeroElderTitanParametersTest {
  public static void main(String[] args) {
    {
      int[] expected = {0, 0, 1300, 1300, 1300, 1300, 1300, 1300, 1300, 1300, 1300, 1300};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.channel("elder_titan_echo_stomp", level) == expected[level + 1]
            : "elder_titan_echo_stomp channel level " + level;
    }
    {
      int[] expected = {0, 0, 275, 275, 275, 275, 275, 275, 275, 275, 275, 275};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("elder_titan_ancestral_spirit", level) == expected[level + 1]
            : "elder_titan_ancestral_spirit radius level " + level;
    }
    assert "elder_titan".equals(BattleCatalog.innateOwner("elder_titan_momentum"));
    var panel = BattleProviders.panel("elder_titan");
    assert !panel.selectUltimate("elder_titan_echo_stomp", 5, false);
    assert panel.readiness("elder_titan_echo_stomp", 1, 0, false, null, null, 80, 80) == null;
    {
      String key = "elder_titan_earth_splitter";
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
