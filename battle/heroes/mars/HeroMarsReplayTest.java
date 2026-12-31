package io.github.fenghanyue.dotareplay;

final class HeroMarsReplayTest {
  public static void main(String[] args) throws Exception {
    var rules = new BattleRules("dota_v7055");
    for (int range : new int[] {900, 1000, 1100, 1200})
      assert new BattleRules.Width(125, 125).equals(rules.width("mars_spear", range));
    assert rules.width("mars_spear", 700) == null;
    assert new BattleRules("unknown").width("mars_spear", 1200) == null;
    assert HeroMarsEvents.marsSweep(560, 0, 1400, 0, 334, 1200, 1);
    assert HeroMarsEvents.marsSweep(560, 149, 1400, 0, 400, 1200, 150);
    assert !HeroMarsEvents.marsSweep(560, 152, 1400, 0, 400, 1200, 150);
    assert !HeroMarsEvents.marsSweep(560, 0, -1400, 0, 400, 1200, 1);
    assert !HeroMarsEvents.marsSweep(560, 0, 1400, 0, 800, 1200, 1);
    assert !HeroMarsEvents.marsSweep(1300, 0, 1400, 0, 930, 1200, 1);
    assert !HeroMarsEvents.marsSweep(0, 0, 0, 0, 0, 1200, 1);
  }
}
