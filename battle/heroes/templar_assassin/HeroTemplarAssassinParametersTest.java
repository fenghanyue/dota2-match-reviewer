package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class HeroTemplarAssassinParametersTest {
  public static void main(String[] args) {
    {
      int[] expected = {0, 0, 2000, 2000, 2000, 2000, 2000, 2000, 2000, 2000, 2000, 2000};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.channel("templar_assassin_trap_teleport", level) == expected[level + 1]
            : "templar_assassin_trap_teleport channel level " + level;
    }
    assert "templar_assassin".equals(BattleCatalog.innateOwner("templar_assassin_inner_peace"));
    var panel = BattleProviders.panel("templar_assassin");
    assert !panel.selectUltimate("templar_assassin_refraction", 5, false);
    assert panel.readiness("templar_assassin_refraction", 1, 0, false, null, null, 80, 80) == null;
    {
      String key = "templar_assassin_psionic_trap";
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
