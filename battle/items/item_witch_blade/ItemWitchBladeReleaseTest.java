package io.github.fenghanyue.dotareplay;

final class ItemWitchBladeReleaseTest {
  public static void main(String[] args) {
    // Late point/unit evidence only. Never assign an unconfirmed handle.
    assert ItemWitchBladeRelease.lateAim(108, 6, false, 4802009, 4802009);
    assert ItemWitchBladeRelease.lateAim(102, 5, true, 0, 0);
    assert ItemWitchBladeRelease.lateAim(91, 6, false, 8405336, 8405336);
    assert ItemWitchBladeRelease.lateAim(120, 5, true, 0, 0);
    assert !ItemWitchBladeRelease.lateAim(90, 5, true, 0, 0);
    assert !ItemWitchBladeRelease.lateAim(121, 5, true, 0, 0);
    assert !ItemWitchBladeRelease.lateAim(108, 6, false, 4802009, 0);
    assert !ItemWitchBladeRelease.lateAim(108, 6, false, 4802009, 4802009 + 16384);
    assert !ItemWitchBladeRelease.lateAim(108, 5, true, 0, 4802009);
    assert !ItemWitchBladeRelease.lateAim(108, 5, false, 0, 0);
    assert !ItemWitchBladeRelease.lateAim(108, 7, true, 0, 0);
  }
}
