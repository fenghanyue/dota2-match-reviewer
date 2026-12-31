package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class HeroCrystalMaidenParametersTest {
  public static void main(String[] args) {
    {
      int[] expected = {0, 0, 425, 425, 425, 425, 425, 425, 425, 425, 425, 425};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("crystal_maiden_crystal_nova", level) == expected[level + 1]
            : "crystal_maiden_crystal_nova radius level " + level;
    }
    assert "crystal_maiden".equals(BattleCatalog.innateOwner("crystal_maiden_glacial_guard"));
    {
      int[] expected = {0, 0, 10000, 10000, 10000, 10000, 10000, 10000, 10000, 10000, 10000, 10000};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.channel("crystal_maiden_freezing_field", level) == expected[level + 1]
            : "crystal_maiden_freezing_field channel level " + level;
    }
    var panel = BattleProviders.panel("crystal_maiden");
    assert !panel.selectUltimate("crystal_maiden_crystal_nova", 5, false);
    assert panel.readiness("crystal_maiden_crystal_nova", 1, 0, false, null, null, 80, 80) == null;
    {
      String key = "crystal_maiden_freezing_field";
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
