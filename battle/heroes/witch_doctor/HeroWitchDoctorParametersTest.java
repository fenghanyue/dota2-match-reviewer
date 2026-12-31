package io.github.fenghanyue.dotareplay;

/** 7.42 constants and panel behaviour observed on 13d3fb0. Level tables cover -1 through 10. */
final class HeroWitchDoctorParametersTest {
  public static void main(String[] args) {
    {
      int[] expected = {0, 0, 200, 200, 200, 200, 200, 200, 200, 200, 200, 200};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.radius("witch_doctor_maledict", level) == expected[level + 1]
            : "witch_doctor_maledict radius level " + level;
    }
    assert "witch_doctor".equals(BattleCatalog.innateOwner("witch_doctor_gris_gris"));
    {
      int[] expected = {0, 0, 8000, 8000, 8000, 8000, 8000, 8000, 8000, 8000, 8000, 8000};
      for (int level = -1; level <= 10; level++)
        assert BattleCatalog.channel("witch_doctor_death_ward", level) == expected[level + 1]
            : "witch_doctor_death_ward channel level " + level;
    }
    var panel = BattleProviders.panel("witch_doctor");
    assert !panel.selectUltimate("witch_doctor_paralyzing_cask", 5, false);
    assert panel.readiness("witch_doctor_paralyzing_cask", 1, 0, false, null, null, 80, 80) == null;
    {
      String key = "witch_doctor_death_ward";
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
