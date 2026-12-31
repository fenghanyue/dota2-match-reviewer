package io.github.fenghanyue.dotareplay;

final class UnitRoshanSlamReleaseTest {
  public static void main(String[] args) {
    // Late point/unit evidence only. Never assign an unconfirmed handle.
    assert UnitRoshanSlamRelease.lateAim(108, 6, false, 4802009, 4802009);
    assert UnitRoshanSlamRelease.lateAim(102, 5, true, 0, 0);
    assert UnitRoshanSlamRelease.lateAim(91, 6, false, 8405336, 8405336);
    assert UnitRoshanSlamRelease.lateAim(120, 5, true, 0, 0);
    assert !UnitRoshanSlamRelease.lateAim(90, 5, true, 0, 0);
    assert !UnitRoshanSlamRelease.lateAim(121, 5, true, 0, 0);
    assert !UnitRoshanSlamRelease.lateAim(108, 6, false, 4802009, 0);
    assert !UnitRoshanSlamRelease.lateAim(108, 6, false, 4802009, 4802009 + 16384);
    assert !UnitRoshanSlamRelease.lateAim(108, 5, true, 0, 4802009);
    assert !UnitRoshanSlamRelease.lateAim(108, 5, false, 0, 0);
    assert !UnitRoshanSlamRelease.lateAim(108, 7, true, 0, 0);
  }
}
