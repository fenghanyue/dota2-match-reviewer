package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.Modifier;

/** A teleport status can belong to the observed spell even without a matched order. */
final class HeroFurionTeleportTest {
  public static void main(String[] args) throws Exception {
    var feed = new BattleTestFeed();
    var registry = new BattleRegistry(ReplayProfile.OFF);
    new BattleExport(feed.feed, "dota_v7055", registry);
    var input = registry.require(BattleInput.class);
    input.slots.put(500, 6);
    input.now = 32700;
    var journal = registry.require(BattleJournal.class);
    var occurrence = registry.require(BattleModifierEvents.class);
    var owner = registry.observe("furion_teleportation");
    assert "furion".equals(owner);
    var prep = new Modifier(1251, 488, 500, 19003, 0, "modifier_teleporting", 1, 3000, false);
    occurrence.carrier(owner, prep, 981, 2, null, "furion_teleportation");
    assert journal.links.size() == 1;
    var link = journal.links.get(0);
    assert link[0].equals(32700) && link[1].equals(2) && link[3].equals(6);
    assert link[5].equals(1251) && link[6].equals(488) && link[7].equals(500);
    assert link[8].equals(journal.names.get("furion_teleportation"));
    assert link[9].equals(-1) && link[10].equals(3000) && link[11].equals(19003);
    assert registry.require(BattleIntervals.class).heroEffects.get(1251) == link;
    var unrelated = new Modifier(1252, 488, 500, 19003, 0, "modifier_teleported", 1, 3000, false);
    occurrence.carrier(owner, unrelated, 981, 2, null, "furion_teleportation");
    assert journal.links.size() == 1;
  }
}
