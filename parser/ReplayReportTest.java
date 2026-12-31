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
    System.out.println("OK pause counter");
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
