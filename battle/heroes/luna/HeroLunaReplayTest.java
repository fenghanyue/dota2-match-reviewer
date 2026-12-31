package io.github.fenghanyue.dotareplay;

import java.util.Arrays;

final class HeroLunaReplayTest {
  public static void main(String[] args) throws Exception {
    var rules = new BattleRules("dota_v7055");
    for (String r :
        new String[] {
          "luna_glaive_bounce",
          "luna_moon_glaive_bounce",
          "luna_ti9_gold_moon_glaive_bounce",
          "luna_ti9_moon_glaive_bounce"
        }) {
      assert "luna_moon_glaive".equals(rules.linear(r));
      assert new BattleRules("unknown").linear(r) == null;
    }
    assert rules.linear("luna_moon_glaive_impact") == null;
    // 9167749591, 43:34.000. One impact, with an older Pendulum tick
    // logged against the same hero and spell in the same millisecond.
    String pendulum = "modifier_item_prophets_pendulum", victim = "dawnbreaker";
    var release =
        Arrays.asList(
            new Object[] {10, 0, "modifier_stack_event", victim, victim, pendulum, 298},
            new Object[] {12, 1, "damage", "luna", victim, "luna_lucent_beam", 3},
            new Object[] {12, 1, "modifier_stack_event", victim, victim, pendulum, 244},
            new Object[] {12, 1, "modifier_stack_event", victim, victim, pendulum, 267},
            new Object[] {12, 1, "damage", "luna", victim, "luna_lucent_beam", 54});
    assert HeroLunaEvents.releasedBeams(release, 12, victim) == 1;
    assert HeroLunaEvents.releasedBeams(release, 12, "axe") == 0;
    assert HeroLunaEvents.releasedBeams(release.subList(1, 5), 12, victim) == 0;
    assert HeroLunaEvents.releasedBeams(release.subList(0, 4), 12, victim) == 0;
    assert HeroLunaEvents.releasedBeams(Arrays.asList(release.get(1), release.get(4)), 12, victim)
        == 0;
  }
}
