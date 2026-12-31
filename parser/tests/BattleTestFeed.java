package io.github.fenghanyue.dotareplay;

/** Per-test packet source without a DEM. No matching rules or assertions live here. */
final class BattleTestFeed {
    final ReplayRoster roster=new ReplayRoster();
    final ReplayEntities raw=new ReplayEntities(()->null,()->null);
    final ReplayClock clock=new ReplayClock();
    final ReplayVision vision=new ReplayVision(raw);
    final ReplayUpgrades upgrades=new ReplayUpgrades(raw,roster,ReplayProfile.OFF);
    final ReplayCombat combat=new ReplayCombat(raw,clock,ReplayProfile.OFF);
    final BattleFeed feed=new BattleFeed(raw,roster,clock,vision,upgrades,combat,ReplayProfile.OFF);
}
