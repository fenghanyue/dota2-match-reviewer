package io.github.fenghanyue.dotareplay;

/** Optional annotation of a raw status. A known sign does not imply a known source. */
final class ReplayStatus {
  record Annotation(String id, Boolean positive, String icon) {}

  static Annotation find(String key) {
    return BattleProviders.feed(key);
  }
}
