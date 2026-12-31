package io.github.fenghanyue.dotareplay;

final class HeroStormSpiritReplayTest {
  public static void main(String[] args) throws Exception {
    var rules = new BattleRules("dota_v7055");
    var learned =
        java.util.List.of(
            java.util.Set.of("special_bonus_unique_storm_spirit_7"),
            java.util.Set.of("special_bonus_unique_witch_doctor_maledict_spread"));
    assert "storm_spirit_overload"
        .equals(rules.talentFlight("stormspirit_base_attack", 1400, learned));
    assert rules.talentFlight("stormspirit_base_attack", 1400, java.util.List.of()) == null;
    assert rules.talentFlight("stormspirit_base_attack", 1200, learned) == null;
    assert new BattleRules("unknown").talentFlight("stormspirit_base_attack", 1400, learned)
        == null;
  }
}
