package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class HeroRingmasterParametersTest {
  public static void main(String[] args) {
    {
      int[] expected = {0, 0, 1000, 1000, 1000, 1000, 1000, 1000, 1000, 1000, 1000, 1000};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.channel("ringmaster_tame_the_beasts", level) == expected[level + 1]
            : "ringmaster_tame_the_beasts channel level " + level;
    }
    {
      int[] expected = {0, 0, 275, 275, 275, 275, 275, 275, 275, 275, 275, 275};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("ringmaster_spotlight", level) == expected[level + 1]
            : "ringmaster_spotlight radius level " + level;
    }
    assert "ringmaster".equals(BattleCatalog.innateOwner("ringmaster_dark_carnival_souvenirs"));
    var panel = BattleProviders.panel("ringmaster");
    assert !panel.selectUltimate("ringmaster_tame_the_beasts", 5, false);
    assert panel.readiness("ringmaster_tame_the_beasts", 1, 0, false, null, null, 80, 80) == null;
    {
      String key = "ringmaster_wheel";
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
