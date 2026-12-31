package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class HeroSkywrathMageParametersTest {
  public static void main(String[] args) {
    assert "skywrath_mage".equals(BattleCatalog.innateOwner("skywrath_mage_shield_of_the_scion"));
    {
      int[] expected = {0, 0, 170, 170, 170, 170, 170, 170, 170, 170, 170, 170};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("skywrath_mage_mystic_flare", level) == expected[level + 1]
            : "skywrath_mage_mystic_flare radius level " + level;
    }
    var panel = BattleProviders.panel("skywrath_mage");
    assert !panel.selectUltimate("skywrath_mage_arcane_bolt", 5, false);
    assert panel.readiness("skywrath_mage_arcane_bolt", 1, 0, false, null, null, 80, 80) == null;
    {
      String key = "skywrath_mage_mystic_flare";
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
