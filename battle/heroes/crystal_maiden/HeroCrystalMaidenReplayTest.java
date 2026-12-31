package io.github.fenghanyue.dotareplay;

final class HeroCrystalMaidenReplayTest {
  public static void main(String[] args) throws Exception {
    // The size is checked separately from the visual scale. A Nova
    // particle also occurs with a smaller size on other effects.
    var rules = new BattleRules("dota_v7055");
    String nova = "crystal_maiden_crystal_nova";
    assert rules.size(nova, "maiden_crystal_nova", 425, 425, 2, 1000) == 425;
    assert rules.size(nova, "maiden_crystal_nova", 425, 250, 2, 1000) == 0;
    assert rules.size(nova, "maiden_crystal_nova", 425, 425, 1, 1000) == 0;
    assert rules.size(nova, "maiden_crystal_nova", 425, 425, 2, 999) == 0;
    assert new BattleRules("unknown").size(nova, "maiden_crystal_nova", 425, 425, 2, 1000) == 0;
  }
}
