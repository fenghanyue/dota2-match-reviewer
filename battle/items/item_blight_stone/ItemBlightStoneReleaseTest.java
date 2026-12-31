package io.github.fenghanyue.dotareplay;

final class ItemBlightStoneReleaseTest {
  public static void main(String[] args) {
    // Late point/unit evidence only. Never assign an unconfirmed handle.
    assert ItemBlightStoneRelease.lateAim(108, 6, false, 4802009, 4802009);
    assert ItemBlightStoneRelease.lateAim(102, 5, true, 0, 0);
    assert ItemBlightStoneRelease.lateAim(91, 6, false, 8405336, 8405336);
    assert ItemBlightStoneRelease.lateAim(120, 5, true, 0, 0);
    assert !ItemBlightStoneRelease.lateAim(90, 5, true, 0, 0);
    assert !ItemBlightStoneRelease.lateAim(121, 5, true, 0, 0);
    assert !ItemBlightStoneRelease.lateAim(108, 6, false, 4802009, 0);
    assert !ItemBlightStoneRelease.lateAim(108, 6, false, 4802009, 4802009 + 16384);
    assert !ItemBlightStoneRelease.lateAim(108, 5, true, 0, 4802009);
    assert !ItemBlightStoneRelease.lateAim(108, 5, false, 0, 0);
    assert !ItemBlightStoneRelease.lateAim(108, 7, true, 0, 0);
  }
}
