package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.Cast;

/** The particle can precede the cast timestamp by one server tick in 9165190982. */
final class HeroPhoenixRayTest {
  public static void main(String[] args) {
    var ray =
        new Cast(
            999,
            1077900,
            32337,
            "phoenix_sun_ray",
            6,
            3622388,
            16287223,
            0,
            1,
            0,
            0,
            null,
            255,
            null,
            null);
    assert HeroPhoenixEvents.rayReference(null, 1077867) == -1;
    assert HeroPhoenixEvents.rayReference(ray, 1077867) == -1;
    assert HeroPhoenixEvents.rayReference(ray, 1077899) == -1;
    assert HeroPhoenixEvents.rayReference(ray, 1077900) == 999;
    assert HeroPhoenixEvents.rayReference(ray, 1077901) == 999;
  }
}
