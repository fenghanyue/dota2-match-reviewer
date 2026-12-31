package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class HeroTrollWarlordParametersTest {
  public static void main(String[] args) {
    assert "troll_warlord".equals(BattleCatalog.innateOwner("troll_warlord_switch_stance"));
    {
      int[] expected = {0, 0, 450, 450, 450, 450, 450, 450, 450, 450, 450, 450};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("troll_warlord_whirling_axes_melee", level)
                == expected[level + 1]
            : "troll_warlord_whirling_axes_melee radius level " + level;
    }
    var panel = BattleProviders.panel("troll_warlord");
    assert !panel.selectUltimate("troll_warlord_switch_stance", 5, false);
    assert panel.readiness("troll_warlord_switch_stance", 1, 0, false, null, null, 80, 80) == null;
    {
      String key = "troll_warlord_battle_trance";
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
