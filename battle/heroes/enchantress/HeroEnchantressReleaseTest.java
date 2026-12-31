package io.github.fenghanyue.dotareplay;

final class HeroEnchantressReleaseTest {
  public static void main(String[] args) {
    // Late point/unit evidence only. Never assign an unconfirmed handle.
    assert HeroEnchantressRelease.lateAim(108, 6, false, 4802009, 4802009);
    assert HeroEnchantressRelease.lateAim(102, 5, true, 0, 0);
    assert HeroEnchantressRelease.lateAim(91, 6, false, 8405336, 8405336);
    assert HeroEnchantressRelease.lateAim(120, 5, true, 0, 0);
    assert !HeroEnchantressRelease.lateAim(90, 5, true, 0, 0);
    assert !HeroEnchantressRelease.lateAim(121, 5, true, 0, 0);
    assert !HeroEnchantressRelease.lateAim(108, 6, false, 4802009, 0);
    assert !HeroEnchantressRelease.lateAim(108, 6, false, 4802009, 4802009 + 16384);
    assert !HeroEnchantressRelease.lateAim(108, 5, true, 0, 4802009);
    assert !HeroEnchantressRelease.lateAim(108, 5, false, 0, 0);
    assert !HeroEnchantressRelease.lateAim(108, 7, true, 0, 0);
  }
}
