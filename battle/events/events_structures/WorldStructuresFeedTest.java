package io.github.fenghanyue.dotareplay;

final class WorldStructuresFeedTest {
  public static void main(String[] args) {
    var expected = new ReplayStatus.Annotation(null, true, null);
    assert expected.equals(ReplayStatus.find("modifier_fountain_aura_buff"));
    assert ReplayStatus.find("modifier_fountain_aura_buff_unknown") == null;
    assert expected.equals(ReplayStatus.find("modifier_tower_aura_bonus"));
    assert ReplayStatus.find("modifier_tower_aura_bonus_unknown") == null;
    assert ReplayStatus.find(null) == null;
  }
}
