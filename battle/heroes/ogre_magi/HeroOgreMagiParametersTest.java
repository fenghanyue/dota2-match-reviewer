package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class HeroOgreMagiParametersTest {
  public static void main(String[] args) {
    assert "ogre_magi".equals(BattleCatalog.innateOwner("ogre_magi_dumb_luck"));
    var panel = BattleProviders.panel("ogre_magi");
    assert !panel.selectUltimate("ogre_magi_fireblast", 5, false);
    assert panel.readiness("ogre_magi_fireblast", 1, 0, false, null, null, 80, 80) == null;
    {
      String key = "ogre_magi_multicast";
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
