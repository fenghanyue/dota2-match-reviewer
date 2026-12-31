package io.github.fenghanyue.dotareplay;

final class HeroRubickPanelTest {
  public static void main(String[] args) {
    var panel = HeroRubickPanel.INSTANCE;
    assert panel.selectUltimate("rubick_spell_steal", 5, false);
    assert !panel.selectUltimate("enigma_black_hole", 5, false);
    assert !panel.selectUltimate("ancient_apparition_ice_blast", 3, true);
    assert !panel.selectUltimate("rubick_empty1", 5, true);
  }
}
