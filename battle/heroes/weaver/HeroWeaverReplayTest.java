package io.github.fenghanyue.dotareplay;

final class HeroWeaverReplayTest {
  public static void main(String[] args) throws Exception {
    assert HeroWeaverPanel.shareWeaverLapseCooldown(0f, 30f).floatValue()
        == 30f; // first ally packet
    assert HeroWeaverPanel.shareWeaverLapseCooldown(30f, 0f).floatValue()
        == 30f; // first self packet
    assert HeroWeaverPanel.shareWeaverLapseCooldown(null, 0f).floatValue() == 0f;
    assert HeroWeaverPanel.shareWeaverLapseCooldown(null, null) == null;
  }
}
