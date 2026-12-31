package io.github.fenghanyue.dotareplay;

final class UnitFrogmenCongregationOfTheDeepReleaseTest {
  public static void main(String[] args) {
    // Late point/unit evidence only. Never assign an unconfirmed handle.
    assert UnitFrogmenCongregationOfTheDeepRelease.lateAim(108, 6, false, 4802009, 4802009);
    assert UnitFrogmenCongregationOfTheDeepRelease.lateAim(102, 5, true, 0, 0);
    assert UnitFrogmenCongregationOfTheDeepRelease.lateAim(91, 6, false, 8405336, 8405336);
    assert UnitFrogmenCongregationOfTheDeepRelease.lateAim(120, 5, true, 0, 0);
    assert !UnitFrogmenCongregationOfTheDeepRelease.lateAim(90, 5, true, 0, 0);
    assert !UnitFrogmenCongregationOfTheDeepRelease.lateAim(121, 5, true, 0, 0);
    assert !UnitFrogmenCongregationOfTheDeepRelease.lateAim(108, 6, false, 4802009, 0);
    assert !UnitFrogmenCongregationOfTheDeepRelease.lateAim(
        108, 6, false, 4802009, 4802009 + 16384);
    assert !UnitFrogmenCongregationOfTheDeepRelease.lateAim(108, 5, true, 0, 4802009);
    assert !UnitFrogmenCongregationOfTheDeepRelease.lateAim(108, 5, false, 0, 0);
    assert !UnitFrogmenCongregationOfTheDeepRelease.lateAim(108, 7, true, 0, 0);
  }
}
