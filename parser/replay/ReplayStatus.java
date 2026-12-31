package io.github.fenghanyue.dotareplay;

import java.util.*;

/** Fallback annotations for world auras, runes and raw status names that carry no source. */
final class ReplayStatus {

  private static final Set<String> POSITIVE =
      Set.of(
          "modifier_fountain_aura_buff",
          "modifier_tower_aura_bonus",
          "modifier_rune_haste",
          "modifier_rune_regen");
  private static final Set<String> NEGATIVE =
      Set.of("modifier_stunned", "modifier_silence", "modifier_bashed", "modifier_rooted");

  record Annotation(String id, Boolean positive, String icon) {}

  static Annotation find(String key) {
    if (key == null) return null;
    Annotation annotated = BattleProviders.feed(key);
    if (annotated != null) return annotated;
    if (POSITIVE.contains(key)) return new Annotation(null, true, null);
    if (NEGATIVE.contains(key)) return new Annotation(null, false, null);
    return null;
  }
}
