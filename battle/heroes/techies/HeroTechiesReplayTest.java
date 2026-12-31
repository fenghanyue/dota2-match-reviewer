package io.github.fenghanyue.dotareplay;

final class HeroTechiesReplayTest {
  public static void main(String[] args) throws Exception {
    assert "cooldown"
        .equals(ReplayAbilities.ultimateState("techies_land_mines", 1, 0, false, 0, 7, 200, 100));
    assert "ready"
        .equals(ReplayAbilities.ultimateState("techies_land_mines", 1, 0, false, 1, 7, 200, 100));
  }
}
