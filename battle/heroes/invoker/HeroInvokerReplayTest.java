package io.github.fenghanyue.dotareplay;

final class HeroInvokerReplayTest {
  public static void main(String[] args) throws Exception {
    var panel = HeroInvokerPanel.INSTANCE;
    String[] choices = {"none", "quas", "wex", "exort"};
    assert panel.selectedUpgrade();
    for (int i = 0; i < choices.length; i++) {
      assert choices[i].equals(ReplayUpgrades.upgrade(panel, true, i));
      assert "none".equals(ReplayUpgrades.upgrade(panel, false, i));
    }
    assert "active".equals(ReplayUpgrades.upgrade(panel, true, null));
    assert "active".equals(ReplayUpgrades.upgrade(panel, true, 77));
    assert "ready"
        .equals(ReplayAbilities.ultimateState("invoker_invoke", 1, 0, false, null, null, null, 0));
  }
}
