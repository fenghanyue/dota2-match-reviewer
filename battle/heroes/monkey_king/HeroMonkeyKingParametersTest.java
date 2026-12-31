package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class HeroMonkeyKingParametersTest {
  public static void main(String[] args) {
    assert "monkey_king".equals(BattleCatalog.innateOwner("monkey_king_mischief"));
    {
      int[] expected = {0, 0, 750, 750, 750, 750, 750, 750, 750, 750, 750, 750};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("monkey_king_wukongs_command", level) == expected[level + 1]
            : "monkey_king_wukongs_command radius level " + level;
    }
    {
      int[] expected = {0, 0, 1750, 1750, 1750, 1750, 1750, 1750, 1750, 1750, 1750, 1750};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.channel("monkey_king_primal_spring", level) == expected[level + 1]
            : "monkey_king_primal_spring channel level " + level;
    }
    var panel = BattleProviders.panel("monkey_king");
    assert !panel.selectUltimate("monkey_king_boundless_strike", 5, false);
    assert panel.readiness("monkey_king_boundless_strike", 1, 0, false, null, null, 80, 80) == null;
    {
      String key = "monkey_king_wukongs_command";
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
