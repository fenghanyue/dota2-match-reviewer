package io.github.fenghanyue.dotareplay;

final class HeroMeepoLinkedRankTest {
  public static void main(String[] args) {
    var definition = HeroMeepoDefinition.INSTANCE;
    String start = "meepo_fling", release = "meepo_fling_release";
    assert definition.linkedRank(release, java.util.Set.of(start, release));
    assert !definition.linkedRank(start, java.util.Set.of(start, release));
    assert !definition.linkedRank(release, java.util.Set.of(release));
    assert !definition.linkedRank(release, java.util.Set.of(start + "_other"));
  }
}
