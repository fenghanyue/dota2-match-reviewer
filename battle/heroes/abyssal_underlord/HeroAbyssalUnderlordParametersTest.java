package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class HeroAbyssalUnderlordParametersTest {
  public static void main(String[] args) {
    {
      int[] expected = {0, 0, 425, 425, 425, 425, 425, 425, 425, 425, 425, 425};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("abyssal_underlord_firestorm", level) == expected[level + 1]
            : "abyssal_underlord_firestorm radius level " + level;
    }
    {
      int[] expected = {0, 0, 400, 400, 400, 400, 400, 400, 400, 400, 400, 400};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("abyssal_underlord_pit_of_malice", level) == expected[level + 1]
            : "abyssal_underlord_pit_of_malice radius level " + level;
    }
    assert "abyssal_underlord".equals(BattleCatalog.innateOwner("abyssal_underlord_raid_boss"));
    var panel = BattleProviders.panel("abyssal_underlord");
    assert !panel.selectUltimate("abyssal_underlord_firestorm", 5, false);
    assert panel.readiness("abyssal_underlord_firestorm", 1, 0, false, null, null, 80, 80) == null;
    {
      String key = "abyssal_underlord_dark_portal";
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
