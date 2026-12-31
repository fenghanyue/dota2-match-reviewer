package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class HeroChaosKnightParametersTest {
  public static void main(String[] args) {
    assert "chaos_knight".equals(BattleCatalog.innateOwner("chaos_knight_armageddon"));
    assert "chaos_knight".equals(BattleCatalog.innateOwner("chaos_knight_armageddons_flank_end"));
    var panel = BattleProviders.panel("chaos_knight");
    assert !panel.selectUltimate("chaos_knight_chaos_bolt", 5, false);
    assert panel.readiness("chaos_knight_chaos_bolt", 1, 0, false, null, null, 80, 80) == null;
    {
      String key = "chaos_knight_phantasm";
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
