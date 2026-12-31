package io.github.fenghanyue.dotareplay;

final class UnitPlusGuildBannerReleaseTest {
  public static void main(String[] args) {
    // Late point/unit evidence only. Never assign an unconfirmed handle.
    assert UnitPlusGuildBannerRelease.lateAim(108, 6, false, 4802009, 4802009);
    assert UnitPlusGuildBannerRelease.lateAim(102, 5, true, 0, 0);
    assert UnitPlusGuildBannerRelease.lateAim(91, 6, false, 8405336, 8405336);
    assert UnitPlusGuildBannerRelease.lateAim(120, 5, true, 0, 0);
    assert !UnitPlusGuildBannerRelease.lateAim(90, 5, true, 0, 0);
    assert !UnitPlusGuildBannerRelease.lateAim(121, 5, true, 0, 0);
    assert !UnitPlusGuildBannerRelease.lateAim(108, 6, false, 4802009, 0);
    assert !UnitPlusGuildBannerRelease.lateAim(108, 6, false, 4802009, 4802009 + 16384);
    assert !UnitPlusGuildBannerRelease.lateAim(108, 5, true, 0, 4802009);
    assert !UnitPlusGuildBannerRelease.lateAim(108, 5, false, 0, 0);
    assert !UnitPlusGuildBannerRelease.lateAim(108, 7, true, 0, 0);
  }
}
