package io.github.fenghanyue.dotareplay;

final class HeroRazorReplayTest {
  public static void main(String[] args) throws Exception {
    // The two Plasma Field thinkers can be born together. Preserve the
    // observed launch offset (including packet quantisation) exactly once.
    assert HeroRazorEvents.plasmaStart(1033, 1000, 1000, false) == 1033;
    assert HeroRazorEvents.plasmaStart(1033, 1000, 1000, true) == 1033;
    assert HeroRazorEvents.plasmaStart(1033, 1000, 1800, true) == 1833;
    assert HeroRazorEvents.plasmaStart(1033, 1000, 1867, true) == 1900;
    assert HeroRazorEvents.plasmaStart(1033, 1000, 1800, false) == -1;
    assert HeroRazorEvents.plasmaStart(1033, 1000, 2600, true) == -1;
  }
}
