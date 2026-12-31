package io.github.fenghanyue.dotareplay;

final class WorldStatusFeedTest {
  public static void main(String[] args) {
    var expected = new ReplayStatus.Annotation(null, false, null);
    assert expected.equals(ReplayStatus.find("modifier_stunned"));
    assert ReplayStatus.find("modifier_stunned_unknown") == null;
    assert expected.equals(ReplayStatus.find("modifier_silence"));
    assert ReplayStatus.find("modifier_silence_unknown") == null;
    assert expected.equals(ReplayStatus.find("modifier_bashed"));
    assert ReplayStatus.find("modifier_bashed_unknown") == null;
    assert expected.equals(ReplayStatus.find("modifier_rooted"));
    assert ReplayStatus.find("modifier_rooted_unknown") == null;
    assert ReplayStatus.find(null) == null;
  }
}
