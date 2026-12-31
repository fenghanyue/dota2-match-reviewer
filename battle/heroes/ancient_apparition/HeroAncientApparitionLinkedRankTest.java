package io.github.fenghanyue.dotareplay;

final class HeroAncientApparitionLinkedRankTest {
  public static void main(String[] args) {
    var definition = HeroAncientApparitionDefinition.INSTANCE;
    String start = "ancient_apparition_ice_blast", release = "ancient_apparition_ice_blast_release";
    assert definition.linkedRank(release, java.util.Set.of(start, release));
    assert !definition.linkedRank(start, java.util.Set.of(start, release));
    assert !definition.linkedRank(release, java.util.Set.of(release));
    assert !definition.linkedRank(release, java.util.Set.of(start + "_other"));
  }
}
