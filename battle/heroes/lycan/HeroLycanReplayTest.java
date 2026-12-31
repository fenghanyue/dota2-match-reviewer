package io.github.fenghanyue.dotareplay;

final class HeroLycanReplayTest {
  public static void main(String[] args) throws Exception {
    assert HeroLycanEvents.howlScope(16383, .25f, .75f, false, false, false)
        == HeroLycanEvents.HOWL_DAY;
    assert HeroLycanEvents.howlScope(49151, .25f, .75f, false, false, false)
        == HeroLycanEvents.HOWL_NIGHT;
    assert HeroLycanEvents.howlScope(1024, .25f, .75f, false, false, false)
        == HeroLycanEvents.HOWL_NIGHT;
    assert HeroLycanEvents.howlScope(26000, .25f, .75f, true, false, false)
        == (HeroLycanEvents.HOWL_NIGHT | HeroLycanEvents.HOWL_OVERRIDE);
    assert HeroLycanEvents.howlScope(26000, .25f, .75f, false, true, false)
        == (HeroLycanEvents.HOWL_NIGHT | HeroLycanEvents.HOWL_OVERRIDE);
    assert HeroLycanEvents.howlScope(1000, .25f, .75f, false, false, true)
        == (HeroLycanEvents.HOWL_DAY | HeroLycanEvents.HOWL_OVERRIDE);
    assert HeroLycanEvents.howlScope(26000, .25f, .75f, true, false, true) == 0;
    assert HeroLycanEvents.howlScope(-1, .25f, .75f, false, false, false) == 0;
    assert HeroLycanEvents.howlScope(26000, .25f, .75f, null, false, false) == 0;
    assert BattleCreeps.kind("CDOTA_BaseNPC_Creep_Neutral", "npc_dota_lycan_wolf2", 3, false) < 0;
  }
}
