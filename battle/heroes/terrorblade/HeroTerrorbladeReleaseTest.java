package io.github.fenghanyue.dotareplay;

final class HeroTerrorbladeReleaseTest {
  public static void main(String[] args) {
    // Late point/unit evidence only. Never assign an unconfirmed handle.
    assert HeroTerrorbladeRelease.lateAim(108, 6, false, 4802009, 4802009);
    assert HeroTerrorbladeRelease.lateAim(102, 5, true, 0, 0);
    assert HeroTerrorbladeRelease.lateAim(91, 6, false, 8405336, 8405336);
    assert HeroTerrorbladeRelease.lateAim(120, 5, true, 0, 0);
    assert !HeroTerrorbladeRelease.lateAim(90, 5, true, 0, 0);
    assert !HeroTerrorbladeRelease.lateAim(121, 5, true, 0, 0);
    assert !HeroTerrorbladeRelease.lateAim(108, 6, false, 4802009, 0);
    assert !HeroTerrorbladeRelease.lateAim(108, 6, false, 4802009, 4802009 + 16384);
    assert !HeroTerrorbladeRelease.lateAim(108, 5, true, 0, 4802009);
    assert !HeroTerrorbladeRelease.lateAim(108, 5, false, 0, 0);
    assert !HeroTerrorbladeRelease.lateAim(108, 7, true, 0, 0);
  }
}
