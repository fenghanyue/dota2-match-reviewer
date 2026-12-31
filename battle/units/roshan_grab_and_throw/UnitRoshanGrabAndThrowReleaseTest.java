package io.github.fenghanyue.dotareplay;

final class UnitRoshanGrabAndThrowReleaseTest {
  public static void main(String[] args) {
    // Late point/unit evidence only. Never assign an unconfirmed handle.
    assert UnitRoshanGrabAndThrowRelease.lateAim(108, 6, false, 4802009, 4802009);
    assert UnitRoshanGrabAndThrowRelease.lateAim(102, 5, true, 0, 0);
    assert UnitRoshanGrabAndThrowRelease.lateAim(91, 6, false, 8405336, 8405336);
    assert UnitRoshanGrabAndThrowRelease.lateAim(120, 5, true, 0, 0);
    assert !UnitRoshanGrabAndThrowRelease.lateAim(90, 5, true, 0, 0);
    assert !UnitRoshanGrabAndThrowRelease.lateAim(121, 5, true, 0, 0);
    assert !UnitRoshanGrabAndThrowRelease.lateAim(108, 6, false, 4802009, 0);
    assert !UnitRoshanGrabAndThrowRelease.lateAim(108, 6, false, 4802009, 4802009 + 16384);
    assert !UnitRoshanGrabAndThrowRelease.lateAim(108, 5, true, 0, 4802009);
    assert !UnitRoshanGrabAndThrowRelease.lateAim(108, 5, false, 0, 0);
    assert !UnitRoshanGrabAndThrowRelease.lateAim(108, 7, true, 0, 0);
  }
}
