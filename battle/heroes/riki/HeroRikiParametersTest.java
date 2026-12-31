package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class HeroRikiParametersTest {
  public static void main(String[] args) {
    {
      int[] expected = {0, 0, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("riki_smoke_screen", level) == expected[level + 1]
            : "riki_smoke_screen radius level " + level;
    }
    assert BattleCatalog.radiusBonus("riki_smoke_screen", java.util.Set.of()) == 0;
    assert BattleCatalog.radiusBonus(
            "riki_smoke_screen", java.util.Set.of("special_bonus_unique_riki_7"))
        == 50;
    {
      int[] expected = {0, 0, 425, 425, 425, 425, 425, 425, 425, 425, 425, 425};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("riki_tricks_of_the_trade", level) == expected[level + 1]
            : "riki_tricks_of_the_trade radius level " + level;
    }
    {
      int[] expected = {0, 0, 2000, 2000, 2000, 2000, 2000, 2000, 2000, 2000, 2000, 2000};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.channel("riki_tricks_of_the_trade", level) == expected[level + 1]
            : "riki_tricks_of_the_trade channel level " + level;
    }
    assert "riki".equals(BattleCatalog.innateOwner("riki_innate_backstab"));
    var panel = BattleProviders.panel("riki");
    assert !panel.selectUltimate("riki_smoke_screen", 5, false);
    assert panel.readiness("riki_smoke_screen", 1, 0, false, null, null, 80, 80) == null;
    {
      String key = "riki_backstab";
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
