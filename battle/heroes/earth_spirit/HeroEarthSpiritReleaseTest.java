package io.github.fenghanyue.dotareplay;

final class HeroEarthSpiritReleaseTest {
  public static void main(String[] args) {
    // Late point/unit evidence only. Never assign an unconfirmed handle.
    assert HeroEarthSpiritRelease.lateAim(108, 6, false, 4802009, 4802009);
    assert HeroEarthSpiritRelease.lateAim(102, 5, true, 0, 0);
    assert HeroEarthSpiritRelease.lateAim(91, 6, false, 8405336, 8405336);
    assert HeroEarthSpiritRelease.lateAim(120, 5, true, 0, 0);
    assert !HeroEarthSpiritRelease.lateAim(90, 5, true, 0, 0);
    assert !HeroEarthSpiritRelease.lateAim(121, 5, true, 0, 0);
    assert !HeroEarthSpiritRelease.lateAim(108, 6, false, 4802009, 0);
    assert !HeroEarthSpiritRelease.lateAim(108, 6, false, 4802009, 4802009 + 16384);
    assert !HeroEarthSpiritRelease.lateAim(108, 5, true, 0, 4802009);
    assert !HeroEarthSpiritRelease.lateAim(108, 5, false, 0, 0);
    assert !HeroEarthSpiritRelease.lateAim(108, 7, true, 0, 0);
  }
}
