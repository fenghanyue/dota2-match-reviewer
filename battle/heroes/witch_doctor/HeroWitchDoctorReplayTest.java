package io.github.fenghanyue.dotareplay;

final class HeroWitchDoctorReplayTest {
  public static void main(String[] args) throws Exception {
    var rules = new BattleRules("dota_v7055");
    var learned =
        java.util.List.of(
            java.util.Set.of("special_bonus_unique_storm_spirit_7"),
            java.util.Set.of("special_bonus_unique_witch_doctor_maledict_spread"));
    assert "witch_doctor_maledict"
        .equals(rules.talentFlight("witchdoctor_maledict_projectile", 1200, learned));
    assert rules.talentFlight("witchdoctor_maledict_projectile", 1200, java.util.List.of()) == null;
    assert rules.talentFlight("witchdoctor_maledict_aoe", 1200, learned) == null;
  }
}
