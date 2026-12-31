package io.github.fenghanyue.dotareplay;

final class HeroPrimalBeastLinkedRankTest {
  public static void main(String[] args) {
    var definition = HeroPrimalBeastDefinition.INSTANCE;
    String start = "primal_beast_onslaught", release = "primal_beast_onslaught_release";
    assert definition.linkedRank(release, java.util.Set.of(start, release));
    assert !definition.linkedRank(start, java.util.Set.of(start, release));
    assert !definition.linkedRank(release, java.util.Set.of(release));
    assert !definition.linkedRank(release, java.util.Set.of(start + "_other"));
  }
}
