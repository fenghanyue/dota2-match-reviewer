package io.github.fenghanyue.dotareplay;

final class ItemGreaterFamangoReleaseTest {
  public static void main(String[] args) {
    // Late point/unit evidence only. Never assign an unconfirmed handle.
    assert ItemGreaterFamangoRelease.lateAim(108, 6, false, 4802009, 4802009);
    assert ItemGreaterFamangoRelease.lateAim(102, 5, true, 0, 0);
    assert ItemGreaterFamangoRelease.lateAim(91, 6, false, 8405336, 8405336);
    assert ItemGreaterFamangoRelease.lateAim(120, 5, true, 0, 0);
    assert !ItemGreaterFamangoRelease.lateAim(90, 5, true, 0, 0);
    assert !ItemGreaterFamangoRelease.lateAim(121, 5, true, 0, 0);
    assert !ItemGreaterFamangoRelease.lateAim(108, 6, false, 4802009, 0);
    assert !ItemGreaterFamangoRelease.lateAim(108, 6, false, 4802009, 4802009 + 16384);
    assert !ItemGreaterFamangoRelease.lateAim(108, 5, true, 0, 4802009);
    assert !ItemGreaterFamangoRelease.lateAim(108, 5, false, 0, 0);
    assert !ItemGreaterFamangoRelease.lateAim(108, 7, true, 0, 0);
  }
}
