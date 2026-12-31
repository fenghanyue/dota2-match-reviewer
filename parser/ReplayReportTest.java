package io.github.fenghanyue.dotareplay;

import java.util.ArrayList;
import java.util.Arrays;
import skadistats.clarity.wire.shared.demo.proto.Demo.CGameInfo.CDotaGameInfo;

/** Cases not covered by the ten heroes in the public test match. */
public final class ReplayReportTest {
  public static void main(String[] args) throws Exception {
    var clock = new ReplayClock();
    clock.startTick = clock.previousTick = 100;
    clock.updateClock(100, false, 20);
    clock.updateClock(130, false, 20);
    clock.updateClock(131, true, 20);
    clock.updateClock(331, true, 20);
    assert Math.round(clock.estimatedClock * 1000) == 1000;
    clock.updateClock(332, false, 223);
    assert Math.round(clock.estimatedClock * 1000) == 1000; // resume never winds back
    clock.updateClock(363, false, 223);
    assert Math.round(clock.estimatedClock * 1000) == 2000;
    clock.updateClock(364, true, 223);
    clock.updateClock(394, false, 252);
    assert clock.pausedTicks == 232 && clock.pauses.size() == 2;
    var units = new BattleCreeps();
    var wave = units.new Track(10, 0, 0, 2);
    for (int i = 0; i <= 50; i++) wave.sample(i * 33 - 33, i * 33, 500 + i * 10, 300, 100);
    wave.sample(2970, 3000, 1100, 300, 75);
    wave.sample(3000, 3033, 6000, 500, 50);
    wave.close(3040);
    assert wave.row.equals(
        Arrays.asList(
            10, 0, 0, 2, 3040, 0, 500, 300, 100, 1650, 500, 0, 100, 1320, 0, 0, 100, 30, 100, 0, 75,
            -33, 4900, 200, 50));
    var clipped = units.new Track(12, 0, 4, 4);
    for (int i = 0; i <= 5; i++) clipped.sample(i * 33 - 33, i * 33, 500, 300, 100 - i);
    clipped.close(99);
    assert clipped.row.equals(
        Arrays.asList(12, 0, 4, 4, 99, 0, 500, 300, 100, 33, 0, 0, 99, 33, 0, 0, 98));
    var rest = units.new Track(13, 0, 1, 2);
    rest.sample(0, 0, 500, 300, 100);
    rest.sample(933, 967, 500, 300, 4);
    rest.sample(1033, 1066, 519, 318, 4);
    rest.close(1067);
    assert rest.row.equals(
        Arrays.asList(
            13, 0, 1, 2, 1067, 0, 500, 300, 100, 967, 0, 0, 4, 66, 0, 0, 4, 33, 19, 18, 4));
    // A synthetic tick and the first packet after a pause may share a
    // clock. Preserve the stationary interval and the subsequent turn.
    var resumed = units.new Track(14, 0, 0, 3);
    resumed.sample(0, 0, 500, 300, 100);
    resumed.sample(166, 166, 504, 289, 100);
    resumed.sample(200, 233, 508, 274, 100);
    resumed.sample(267, 300, 513, 253, 100);
    resumed.sample(333, 366, 497, 247, 100);
    resumed.close(400);
    assert resumed.row.equals(
            Arrays.asList(
                14, 0, 0, 3, 400, 0, 500, 300, 100, -166, 4, -11, 100, 134, 9, -36, 100, 66, -16,
                -6, 100))
        : resumed.row;
    var frozen = units.new Track(15, 0, 4, 4);
    frozen.sample(0, 0, 800, 500, 100);
    frozen.sample(500, 500, 785, 495, 90);
    frozen.sample(500, 533, 781, 493, 90);
    frozen.close(534);
    assert frozen.row.equals(
            Arrays.asList(15, 0, 4, 4, 534, 0, 800, 500, 100, -500, -15, -5, 90, 33, -4, -2, 90))
        : frozen.row;
    assert BattleCreeps.kind(
            "CDOTA_BaseNPC_Creep_Neutral", "npc_dota_neutral_black_dragon", 2, true)
        < 0;
    assert BattleCreeps.kind(
            "CDOTA_BaseNPC_Creep_Neutral", "npc_dota_neutral_black_dragon", 4, true)
        == 5;
    assert BattleCreeps.kind(
            "CDOTA_BaseNPC_Creep_Lane", "npc_dota_creep_badguys_flagbearer_upgraded_mega", 3, false)
        == 2;
    System.out.println(
        "OK pause counter, creep identity, motion compression, idle, health and teleport");
    // Listener ties previously made identical DEMs lose areas on Android.
    var tick =
        ReplayExport.class.getMethod(
            "tick", skadistats.clarity.processor.runner.Context.class, boolean.class);
    var order = tick.getAnnotation(skadistats.clarity.event.Order.class);
    assert order != null && order.value() > 0;

    // A late packet can correct the game clock backwards by several ticks.
    // Keep the earlier positions, permit simultaneous waves and replace the
    // future tail. The separate life clock uses pairs instead of quadruples.
    var track =
        new ArrayList<>(
            Arrays.asList(90, 8, 9, 5, 100, 9, 9, 5, 100, 10, 9, 5, 133, 11, 9, 5, 166, 12, 9, 5));
    assert !BattleEvidence.trimAfter(track, 4, 166);
    assert BattleEvidence.trimAfter(track, 4, 100);
    assert track.equals(Arrays.asList(90, 8, 9, 5, 100, 9, 9, 5, 100, 10, 9, 5));
    var life = new ArrayList<>(Arrays.asList(40, 1, 130, 0));
    assert BattleEvidence.trimAfter(life, 2, 109) && life.equals(Arrays.asList(40, 1));
    assert BattleEvidence.trimAfter(life, 2, 0) && life.isEmpty();
    assert !BattleEvidence.trimAfter(life, 2, 0);

    // The clock listener can run before the combat-log listener.
    assert BattleCombatLog.closingLog(72, 72, 20.4, 20.4);
    assert BattleCombatLog.closingLog(72, 72, 20.37, 20.4);
    assert !BattleCombatLog.closingLog(72, 72, 20.4001, 20.4);
    assert !BattleCombatLog.closingLog(73, 72, 20.4, 20.4);
    assert !BattleCombatLog.closingLog(-1, -1, 0, 0);

    assert ReplayRoster.playerName("\u2067\u202e\n ") == null;
    assert "a".repeat(127).equals(ReplayRoster.playerName("a".repeat(127) + "🙂"));
    var parser = new ReplayRoster();
    parser.teams[0] = 2;
    parser.heroNames[0] = "axe";
    parser.teams[1] = 3;
    parser.heroNames[1] = "axe";
    var game = CDotaGameInfo.newBuilder();
    for (int side : new int[] {3, 2, 3}) {
      game.addPlayerInfo(
          CDotaGameInfo.CPlayerInfo.newBuilder()
              .setGameTeam(side)
              .setHeroName("npc_dota_hero_axe")
              .setPlayerName(side == 2 ? " 🪓<A>\n\u202e丁 " : "duplicate"));
    }
    parser.matchPlayers(game.build());
    assert "🪓<A>丁".equals(parser.playerNames[0]);
    assert parser.playerNames[1] == null;
    assert parser.steamIds[0] == null;
    for (String side : new String[] {"goodguys", "badguys"})
      for (String type : new String[] {"melee", "range"})
        for (String lane : new String[] {"top", "mid", "bot"})
          assert ReplayFields.BARRACKS
              .matcher("npc_dota_" + side + "_" + type + "_rax_" + lane)
              .matches();
    assert !ReplayFields.BARRACKS.matcher("npc_dota_badguys_tower3_top").matches();
    System.out.println("OK display names and barracks keys");
  }
}
