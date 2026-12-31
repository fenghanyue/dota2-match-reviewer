package io.github.fenghanyue.dotareplay;

final class ItemEtherealBladeReleaseTest {
  public static void main(String[] args) {
    // Late point/unit evidence only. Never assign an unconfirmed handle.
    assert ItemEtherealBladeRelease.lateAim(108, 6, false, 4802009, 4802009);
    assert ItemEtherealBladeRelease.lateAim(102, 5, true, 0, 0);
    assert ItemEtherealBladeRelease.lateAim(91, 6, false, 8405336, 8405336);
    assert ItemEtherealBladeRelease.lateAim(120, 5, true, 0, 0);
    assert !ItemEtherealBladeRelease.lateAim(90, 5, true, 0, 0);
    assert !ItemEtherealBladeRelease.lateAim(121, 5, true, 0, 0);
    assert !ItemEtherealBladeRelease.lateAim(108, 6, false, 4802009, 0);
    assert !ItemEtherealBladeRelease.lateAim(108, 6, false, 4802009, 4802009 + 16384);
    assert !ItemEtherealBladeRelease.lateAim(108, 5, true, 0, 4802009);
    assert !ItemEtherealBladeRelease.lateAim(108, 5, false, 0, 0);
    assert !ItemEtherealBladeRelease.lateAim(108, 7, true, 0, 0);
  }
}
