package io.github.fenghanyue.dotareplay;

final class HeroLargoReleaseTest {
  public static void main(String[] args) {
    // Late point/unit evidence only. Never assign an unconfirmed handle.
    assert HeroLargoRelease.lateAim(108, 6, false, 4802009, 4802009);
    assert HeroLargoRelease.lateAim(102, 5, true, 0, 0);
    assert HeroLargoRelease.lateAim(91, 6, false, 8405336, 8405336);
    assert HeroLargoRelease.lateAim(120, 5, true, 0, 0);
    assert !HeroLargoRelease.lateAim(90, 5, true, 0, 0);
    assert !HeroLargoRelease.lateAim(121, 5, true, 0, 0);
    assert !HeroLargoRelease.lateAim(108, 6, false, 4802009, 0);
    assert !HeroLargoRelease.lateAim(108, 6, false, 4802009, 4802009 + 16384);
    assert !HeroLargoRelease.lateAim(108, 5, true, 0, 4802009);
    assert !HeroLargoRelease.lateAim(108, 5, false, 0, 0);
    assert !HeroLargoRelease.lateAim(108, 7, true, 0, 0);
  }
}
