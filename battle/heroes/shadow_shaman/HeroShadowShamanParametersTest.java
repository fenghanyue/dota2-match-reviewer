package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class HeroShadowShamanParametersTest {
  public static void main(String[] args) {
    {
      int[] expected = {0, 0, 2400, 3000, 3600, 4200, 0, 0, 0, 0, 0, 0};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.channel("shadow_shaman_shackles", level) == expected[level + 1]
            : "shadow_shaman_shackles channel level " + level;
    }
    assert "shadow_shaman".equals(BattleCatalog.innateOwner("shadow_shaman_fowl_play"));
    {
      int[] expected = {0, 0, 225, 225, 225, 225, 225, 225, 225, 225, 225, 225};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("shadow_shaman_urnaconda", level) == expected[level + 1]
            : "shadow_shaman_urnaconda radius level " + level;
    }
    var panel = BattleProviders.panel("shadow_shaman");
    assert !panel.selectUltimate("shadow_shaman_ether_shock", 5, false);
    assert panel.readiness("shadow_shaman_ether_shock", 1, 0, false, null, null, 80, 80) == null;
    {
      String key = "shadow_shaman_mass_serpent_ward";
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
