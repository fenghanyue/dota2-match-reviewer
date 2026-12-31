package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class HeroInvokerParametersTest {
  public static void main(String[] args) {
    assert "invoker".equals(BattleCatalog.innateOwner("invoker_invoke"));
    {
      int[] expected = {0, 0, 675, 675, 675, 675, 675, 675, 675, 675, 675, 675};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("invoker_emp", level) == expected[level + 1]
            : "invoker_emp radius level " + level;
    }
    {
      int[] expected = {0, 0, 175, 175, 175, 175, 175, 175, 175, 175, 175, 175};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("invoker_sun_strike", level) == expected[level + 1]
            : "invoker_sun_strike radius level " + level;
    }
    var panel = BattleProviders.panel("invoker");
    assert !panel.selectUltimate("invoker_quas", 5, false);
    assert panel.readiness("invoker_quas", 1, 0, false, null, null, 80, 80) == null;
    {
      String key = "invoker_invoke";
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
