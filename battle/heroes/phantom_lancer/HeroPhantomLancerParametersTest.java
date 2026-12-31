package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class HeroPhantomLancerParametersTest {
  public static void main(String[] args) {
    assert "phantom_lancer".equals(BattleCatalog.innateOwner("phantom_lancer_illusory_armaments"));
    var panel = BattleProviders.panel("phantom_lancer");
    assert !panel.selectUltimate("phantom_lancer_spirit_lance", 5, false);
    assert panel.readiness("phantom_lancer_spirit_lance", 1, 0, false, null, null, 80, 80) == null;
    {
      String key = "phantom_lancer_juxtapose";
      assert panel.selectUltimate(key, 4, false);
      assert panel.selectUltimate(key, 5, true);
      assert !panel.selectUltimate(key, 4, true);
      assert panel.readiness(key, -1, 0, false, null, null, 80, 80) == null;
      assert "unlearned".equals(panel.readiness(key, 0, 0, false, null, null, 80, 80));
      assert "ready".equals(panel.readiness(key, 1, 5, true, 0, 10, 0, 80));
      assert "ready".equals(panel.readiness(key, 1, null, false, null, null, null, null));
    }
  }
}
