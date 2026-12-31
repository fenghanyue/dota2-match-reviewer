package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.Cast;

final class HeroWispSubscriptionTest {
  public static void main(String[] args) throws Exception {
    var source = new BattleTestFeed();
    var registry = new BattleRegistry(ReplayProfile.OFF);
    var battle = new BattleExport(source.feed, "dota_v7055", registry);
    var cycle = registry.require(BattleCycle.class);
    var objects = registry.require(BattleObjectEvents.class);
    var entities = registry.require(BattleEntityEvents.class);
    String type = "CDOTA_Wisp_Spirit";
    entities.created(BattleProviders.entitySource(type), type, new RawEntity(471));
    assert registry.active("wisp");
    assert cycle.beforePositions.listeners().isEmpty();
    assert objects.afterLinks.listeners().isEmpty();

    var stolen =
        new Cast(
            232, 24004, 720, "wisp_relocate", 5, 10003, 10004, 0, 3, 1, 1, null, 0, null, null);
    var releases = registry.require(BattleReleases.class);
    releases.accepted(stolen.key(), stolen, null, null, -1, null);
    assert objects.afterLinks.listeners().size() == 1;
    assert cycle.beforePositions.listeners().isEmpty();
    objects.afterLinks(720);
    assert objects.afterLinks.listeners().isEmpty();
    releases.accepted(stolen.key(), stolen, null, null, -1, null);
    battle.selected("wisp");
    battle.selected("wisp");
    assert cycle.beforePositions.listeners().size() == 1;
    objects.afterLinks(721);
    assert objects.afterLinks.listeners().size() == 1;
  }
}
