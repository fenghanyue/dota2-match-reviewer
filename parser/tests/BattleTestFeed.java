package io.github.fenghanyue.dotareplay;

/** Per-test packet source without a DEM. No matching rules or assertions live here. */
final class BattleTestFeed {
  final ReplayRoster roster = new ReplayRoster();
  final ReplayEntities raw = new ReplayEntities(() -> null, () -> null);
  final ReplayClock clock = new ReplayClock();
  final ReplayVision vision = new ReplayVision(raw);
  final ReplayUpgrades upgrades;
  final ReplayCombat combat;
  final BattleFeed feed;

  BattleTestFeed() {
    this(ReplayProfile.OFF);
  }

  BattleTestFeed(ReplayProfile profile) {
    upgrades = new ReplayUpgrades(raw, roster, profile);
    combat = new ReplayCombat(raw, clock, profile);
    feed = new BattleFeed(raw, roster, clock, vision, upgrades, combat, profile);
  }
}
