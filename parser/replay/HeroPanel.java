package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.util.*;

/** Per-hero decisions for the selected skill/upgrade panel. Input rows belong to a single frame. */
interface HeroPanel {

  boolean selectUltimate(String key, int index, boolean occupied);

  String readiness(
      String key,
      Number level,
      Number cd,
      boolean indefinite,
      Number charges,
      Number restore,
      Number mana,
      Number cost);

  default Number reconcile(List<Object> rows, String ultimateKey, Number cooldown) {
    return cooldown;
  }

  default boolean selectedUpgrade() {
    return false;
  }

  String upgrade(boolean present, Number choice);
}
