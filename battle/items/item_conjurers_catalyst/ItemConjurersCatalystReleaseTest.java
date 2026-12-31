package io.github.fenghanyue.dotareplay;

final class ItemConjurersCatalystReleaseTest {
  public static void main(String[] args) {
    // Late point/unit evidence only. Never assign an unconfirmed handle.
    assert ItemConjurersCatalystRelease.lateAim(108, 6, false, 4802009, 4802009);
    assert ItemConjurersCatalystRelease.lateAim(102, 5, true, 0, 0);
    assert ItemConjurersCatalystRelease.lateAim(91, 6, false, 8405336, 8405336);
    assert ItemConjurersCatalystRelease.lateAim(120, 5, true, 0, 0);
    assert !ItemConjurersCatalystRelease.lateAim(90, 5, true, 0, 0);
    assert !ItemConjurersCatalystRelease.lateAim(121, 5, true, 0, 0);
    assert !ItemConjurersCatalystRelease.lateAim(108, 6, false, 4802009, 0);
    assert !ItemConjurersCatalystRelease.lateAim(108, 6, false, 4802009, 4802009 + 16384);
    assert !ItemConjurersCatalystRelease.lateAim(108, 5, true, 0, 4802009);
    assert !ItemConjurersCatalystRelease.lateAim(108, 5, false, 0, 0);
    assert !ItemConjurersCatalystRelease.lateAim(108, 7, true, 0, 0);
  }
}
