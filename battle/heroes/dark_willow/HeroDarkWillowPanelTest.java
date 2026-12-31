package io.github.fenghanyue.dotareplay;

final class HeroDarkWillowPanelTest {
  public static void main(String[] args) {
    var panel = HeroDarkWillowPanel.INSTANCE;
    assert panel.selectUltimate("dark_willow_bedlam", 3, false);
    assert panel.selectUltimate("dark_willow_terrorize", 5, true);
    assert !panel.selectUltimate("dark_willow_bedlam", 3, true);
    assert !panel.selectUltimate("dark_willow_shadow_realm", 5, true);
  }
}
