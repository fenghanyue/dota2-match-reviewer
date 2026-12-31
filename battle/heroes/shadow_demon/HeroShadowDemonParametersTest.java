package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class HeroShadowDemonParametersTest {
  public static void main(String[] args) {
    {
      int[] expected = {0, 0, 675, 675, 675, 675, 675, 675, 675, 675, 675, 675};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("shadow_demon_disseminate", level) == expected[level + 1]
            : "shadow_demon_disseminate radius level " + level;
    }
    {
      int[] expected = {0, 0, 200, 200, 200, 200, 200, 200, 200, 200, 200, 200};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("shadow_demon_shadow_poison", level) == expected[level + 1]
            : "shadow_demon_shadow_poison radius level " + level;
    }
    assert "shadow_demon".equals(BattleCatalog.innateOwner("shadow_demon_menace"));
    var panel = BattleProviders.panel("shadow_demon");
    assert !panel.selectUltimate("shadow_demon_disruption", 5, false);
    assert panel.readiness("shadow_demon_disruption", 1, 0, false, null, null, 80, 80) == null;
    {
      String key = "shadow_demon_demonic_purge";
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
