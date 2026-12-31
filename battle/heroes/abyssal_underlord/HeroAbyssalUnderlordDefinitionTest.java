package io.github.fenghanyue.dotareplay;

/** A stolen/secondary effect can carry a foreign key alongside the engine's particle. */
final class HeroAbyssalUnderlordDefinitionTest {
  public static void main(String[] args) {
    var rules = new BattleRules("dota_v7055");
    String key = "foreign_ability", pre = "underlord_pitofmalice_pre";
    assert rules.candidate(key, pre, 400, 1, 1) == 390;
    assert rules.size(key, pre, 390, 400, 1, 1) == 390;
    assert rules.size(key, pre, 400, 400, 1, 1) == 0;
    assert rules.size(key, pre, 390, 400, 0, 0) == 0;
    assert rules.candidate(key, "underlord_pitofmalice", 400, 10, 0) == 390;
    assert new BattleRules("older").candidate(key, pre, 400, 1, 1) == 400;
  }
}
