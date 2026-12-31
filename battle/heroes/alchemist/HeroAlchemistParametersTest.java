package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class HeroAlchemistParametersTest {
  public static void main(String[] args) {
    {
      int[] expected = {0, 0, 350, 400, 450, 500, 0, 0, 0, 0, 0, 0};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("alchemist_acid_spray", level) == expected[level + 1]
            : "alchemist_acid_spray radius level " + level;
    }
    assert "alchemist".equals(BattleCatalog.innateOwner("alchemist_goblins_greed"));
    var panel = BattleProviders.panel("alchemist");
    assert !panel.selectUltimate("alchemist_acid_spray", 5, false);
    assert panel.readiness("alchemist_acid_spray", 1, 0, false, null, null, 80, 80) == null;
    {
      String key = "alchemist_chemical_rage";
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
