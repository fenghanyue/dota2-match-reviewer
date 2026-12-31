package io.github.fenghanyue.dotareplay;

/** Per-test packet source without a DEM. No matching rules or assertions live here. */
final class BattleTestFeed {
  final ReplayRoster roster = new ReplayRoster();
  final ReplayEntities raw;
  final ReplayClock clock = new ReplayClock();
  final ReplayVision vision;
  final ReplayUpgrades upgrades;
  final ReplayCombat combat;
  final BattleFeed feed;

  BattleTestFeed() {
    this(ReplayProfile.OFF);
  }

  BattleTestFeed(ReplayProfile profile) {
    this(profile, new ReplayEntities(() -> null, () -> null));
  }

  BattleTestFeed(ReplayProfile profile, ReplayEntities raw) {
    this.raw = raw;
    vision = new ReplayVision(raw);
    upgrades = new ReplayUpgrades(raw, roster, profile);
    combat = new ReplayCombat(raw, clock, profile);
    feed = new BattleFeed(raw, roster, clock, vision, upgrades, combat, profile);
  }
}
