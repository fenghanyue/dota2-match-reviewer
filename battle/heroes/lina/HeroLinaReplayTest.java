package io.github.fenghanyue.dotareplay;

final class HeroLinaReplayTest {
  public static void main(String[] args) throws Exception {
    // Laguna Blade uses the actual CP handles. A reflected particle cannot
    // authorize a forward beam, or a hit on the illusion's owner.
    assert HeroLinaEvents.lagunaPair(101, 202, 101, 202, false);
    assert !HeroLinaEvents.lagunaPair(101, 202, 101, 203, false);
    assert !HeroLinaEvents.lagunaPair(101, 202, 202, 101, false);
    assert HeroLinaEvents.lagunaPair(101, 202, 202, 101, true);
    assert !HeroLinaEvents.lagunaPair(101, 0, 202, 101, true);
    assert !HeroLinaEvents.lagunaPair(101, 202, 0, 0, false);
    assert !HeroLinaEvents.lagunaPair(101, 0, 101, 16777215, false);
    BattleRules linaRules = new BattleRules("dota_v7055");
    assert linaRules.shape("lina_laguna_blade") == BattleRules.BAND;
    assert new BattleRules("unknown").shape("lina_laguna_blade") == 0;
    assert linaRules.width("lina_dragon_slave", 1075).equals(new BattleRules.Width(275, 200));
    assert linaRules.width("lina_dragon_slave", 1275).equals(new BattleRules.Width(275, 200));
    assert BattleCatalog.radius("lina_light_strike_array", 1) == 250;
    assert linaRules.size(
            "lina_light_strike_array", "lina_spell_light_strike_array", 250, 250, 250, 250)
        == 250;
    assert linaRules.size("lina_light_strike_array", "lina_spell_light_strike_array", 250, 0, 0, 0)
        == 0;
  }
}
