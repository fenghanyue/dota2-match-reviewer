package io.github.fenghanyue.dotareplay;

final class HeroHoodwinkLinkedRankTest {
  public static void main(String[] args) {
    var definition = HeroHoodwinkDefinition.INSTANCE;
    String start = "hoodwink_sharpshooter", release = "hoodwink_sharpshooter_release";
    assert definition.linkedRank(release, java.util.Set.of(start, release));
    assert !definition.linkedRank(start, java.util.Set.of(start, release));
    assert !definition.linkedRank(release, java.util.Set.of(release));
    assert !definition.linkedRank(release, java.util.Set.of(start + "_other"));
  }
}
