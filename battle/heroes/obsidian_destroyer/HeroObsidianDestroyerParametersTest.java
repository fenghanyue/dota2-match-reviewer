package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class HeroObsidianDestroyerParametersTest {
  public static void main(String[] args) {
    assert "obsidian_destroyer".equals(BattleCatalog.innateOwner("obsidian_destroyer_equilibrium"));
    {
      int[] expected = {0, 0, 500, 525, 550, 0, 0, 0, 0, 0, 0, 0};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("obsidian_destroyer_sanity_eclipse", level)
                == expected[level + 1]
            : "obsidian_destroyer_sanity_eclipse radius level " + level;
    }
    var panel = BattleProviders.panel("obsidian_destroyer");
    assert !panel.selectUltimate("obsidian_destroyer_arcane_orb", 5, false);
    assert panel.readiness("obsidian_destroyer_arcane_orb", 1, 0, false, null, null, 80, 80)
        == null;
    {
      String key = "obsidian_destroyer_sanity_eclipse";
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
