package io.github.fenghanyue.dotareplay;

final class HeroShadowDemonLinkedRankTest {
  public static void main(String[] args) {
    var definition = HeroShadowDemonDefinition.INSTANCE;
    String start = "shadow_demon_shadow_poison", release = "shadow_demon_shadow_poison_release";
    assert definition.linkedRank(release, java.util.Set.of(start, release));
    assert !definition.linkedRank(start, java.util.Set.of(start, release));
    assert !definition.linkedRank(release, java.util.Set.of(release));
    assert !definition.linkedRank(release, java.util.Set.of(start + "_other"));
  }
}
