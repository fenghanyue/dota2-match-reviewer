package io.github.fenghanyue.dotareplay;

final class WorldRunesFeedTest {
  public static void main(String[] args) {
    var expected = new ReplayStatus.Annotation(null, true, null);
    assert expected.equals(ReplayStatus.find("modifier_rune_haste"));
    assert ReplayStatus.find("modifier_rune_haste_unknown") == null;
    assert expected.equals(ReplayStatus.find("modifier_rune_regen"));
    assert ReplayStatus.find("modifier_rune_regen_unknown") == null;
    assert ReplayStatus.find(null) == null;
  }
}
