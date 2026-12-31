package io.github.fenghanyue.dotareplay;

final class ItemJidiPollenBagReleaseTest {
  public static void main(String[] args) {
    // Late point/unit evidence only. Never assign an unconfirmed handle.
    assert ItemJidiPollenBagRelease.lateAim(108, 6, false, 4802009, 4802009);
    assert ItemJidiPollenBagRelease.lateAim(102, 5, true, 0, 0);
    assert ItemJidiPollenBagRelease.lateAim(91, 6, false, 8405336, 8405336);
    assert ItemJidiPollenBagRelease.lateAim(120, 5, true, 0, 0);
    assert !ItemJidiPollenBagRelease.lateAim(90, 5, true, 0, 0);
    assert !ItemJidiPollenBagRelease.lateAim(121, 5, true, 0, 0);
    assert !ItemJidiPollenBagRelease.lateAim(108, 6, false, 4802009, 0);
    assert !ItemJidiPollenBagRelease.lateAim(108, 6, false, 4802009, 4802009 + 16384);
    assert !ItemJidiPollenBagRelease.lateAim(108, 5, true, 0, 4802009);
    assert !ItemJidiPollenBagRelease.lateAim(108, 5, false, 0, 0);
    assert !ItemJidiPollenBagRelease.lateAim(108, 7, true, 0, 0);
  }
}
