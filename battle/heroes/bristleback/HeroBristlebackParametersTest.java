package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class HeroBristlebackParametersTest {
  public static void main(String[] args) {
    {
      int[] expected = {0, 0, 700, 700, 700, 700, 700, 700, 700, 700, 700, 700};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("bristleback_hairball", level) == expected[level + 1]
            : "bristleback_hairball radius level " + level;
    }
    assert "bristleback".equals(BattleCatalog.innateOwner("bristleback_prickly"));
    var panel = BattleProviders.panel("bristleback");
    assert !panel.selectUltimate("bristleback_viscous_nasal_goo", 5, false);
    assert panel.readiness("bristleback_viscous_nasal_goo", 1, 0, false, null, null, 80, 80)
        == null;
    {
      String key = "bristleback_warpath";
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
