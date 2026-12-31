package io.github.fenghanyue.dotareplay;

final class HeroRikiReplayTest {
  public static void main(String[] args) throws Exception {
    // A shared hero name never promotes an illusion or a clone to a
    // roster target. The particle still identifies its own unit handle.
    assert HeroRikiEvents.blinkTarget(0, true, 3, 2, "bex") == 1;
    assert HeroRikiEvents.blinkTarget(0, true, 2, 2, "crystal_maiden") == 2;
    assert HeroRikiEvents.blinkTarget(0, false, 2, 2, "npc_dota_creep_lane") == 3;
    assert HeroRikiEvents.blinkTarget(0, false, 3, 2, "npc_dota_creep_siege") == 3;
    assert HeroRikiEvents.blinkTarget(0, false, 4, 2, "npc_dota_creep_neutral") == 4;
    assert HeroRikiEvents.blinkTarget(128, true, 3, 2, "spirit_breaker") == 5;
    assert HeroRikiEvents.blinkTarget(0, false, 3, 2, "meepo") == 6;
    assert HeroRikiEvents.blinkTarget(0, false, 0, 2, null) == 6;
    BattleRules rikiRules = new BattleRules("dota_v7056");
    String trade = "riki_tricks_of_the_trade";
    assert BattleCatalog.channel(trade, 1) == 2000;
    assert rikiRules.size(trade, "riki_tricks", 425, 425, 425, 425) == 425;
    assert rikiRules.size(trade, "riki_tricks", 425, 450, 450, 450) == 0;
    assert BattleCatalog.radius("riki_smoke_screen", 1)
            + BattleCatalog.radiusBonus(
                "riki_smoke_screen", java.util.Set.of("special_bonus_unique_riki_7"))
        == 450;
    {
      String passive = "riki_backstab";
      assert BattleCatalog.passiveUltimates().contains(passive);
      assert "unlearned".equals(ReplayAbilities.ultimateState(passive, 0, 0, false, 0, 0, 0, 0));
      assert "ready".equals(ReplayAbilities.ultimateState(passive, 1, 8, true, 0, 10, 0, 100));
    }
  }
}
