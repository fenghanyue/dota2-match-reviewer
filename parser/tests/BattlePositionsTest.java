package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;

import java.util.*;

final class BattlePositionsTest {
  public static void main(String[] args) throws Exception {
    var data = new BattleTestFeed();
    var registry = new BattleRegistry(ReplayProfile.OFF);
    new BattleExport(data.feed, "dota_v7055", registry);
    var actors = registry.require(BattlePositions.class);
    var path = actors.paths[2];
    path.at(0, new Point(10, 20), 13, false);
    path.at(70, new Point(80, 90), 13, false);
    path.at(140, new Point(150, 160), 13, false);
    path.at(140, new Point(250, 260), 14, true);
    assert path.data.equals(List.of(-1, 10, 20, 140, 140, 140));
    path.at(150, new Point(160, 170), 14, false);
    path.at(155, null, 14, false);
    path.at(160, new Point(170, 180), 14, false);
    path.at(330, new Point(180, 190), 14, false);
    path.at(501, new Point(190, 200), 14, false);
    path.at(502, new Point(341, 200), 14, false);
    assert path.data
        .subList(6, 21)
        .equals(List.of(-11, 10, 10, -11, 10, 10, 170, 10, 10, -172, 10, 10, -2, 151, 0));
    var p = new Point(300, 400);
    actors.replace(4, p);
    assert actors.next(4, null) == p && actors.next(4, null) == null;
    var packets = registry.require(BattlePositionPackets.class);
    var input = registry.require(BattleInput.class);
    var hero =
        new RawEntity(90)
            .with("m_iHealth", 40)
            .with("CBodyComponent.m_cellX", 128)
            .with("CBodyComponent.m_cellY", 127)
            .with("CBodyComponent.m_vecX", 1)
            .with("CBodyComponent.m_vecY", 20);
    data.roster.heroes[0] = hero;
    data.clock.active = true;
    input.advance(100, 1);
    packets.sample(1, -1);
    assert actors.life.get(0).equals(List.of(100, 1));
    assert actors.previousHeroAlive[0] && actors.previousHeroHandle[0] == hero.getHandle();
    assert actors.paths[0].data.equals(List.of(-101, 16385, 16276));
    actors.instantCuts.add(0);
    actors.replace(0, p);
    input.advance(167, 3);
    packets.sample(3, -1);
    assert actors.instantCuts.isEmpty() && actors.paths[0].x == 300;
    assert actors.previous[0].equals(new Point(16385, 16276));
    assert actors.next(0, null) == null;
    hero.with("m_iHealth", 0);
    input.advance(201, 4);
    packets.sample(4, -1);
    assert actors.life.get(0).equals(List.of(100, 1, 201, 0));
    data.clock.active = false;
    input.advance(198, 5);
    packets.sample(5, -1);
    assert actors.life.get(0).equals(List.of(100, 1, 198, 0));
    actors.paths[0].speedHint = 42;
    packets.reset();
    assert actors.paths[0].speedHint == 0 && actors.previousHeroHandle[0] == 0;
    System.out.println(
        "OK elapsed path deltas, visibility cuts, time boundaries, position correction and final"
            + " clock");
  }
}
