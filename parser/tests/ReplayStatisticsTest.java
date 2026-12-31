package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.util.*;

final class ReplayStatisticsTest {
  public static void main(String[] args) {
    var roster = new ReplayRoster();
    var stats = new ReplayStatistics(roster);
    var player =
        new RawEntity(15).with("p.m_iKills", 1).with("p.m_iDeaths", 1).with("p.m_iAssists", 2);
    var hero = new RawEntity(8).with("m_iCurrentXP", 15).with("m_iCurrentLevel", 6);
    var team =
        new RawEntity(1)
            .with("t.m_iTotalEarnedXP", 520)
            .with("t.m_iNetWorth", 777)
            .with("t.m_iLastHitCount", 14)
            .with("t.m_iDenyCount", 2);
    for (int i = 0; i < 10; i++) {
      roster.teams[i] = i < 5 ? 2 : 3;
      hero.with("m_iPlayerID", i);
      team.with("t.m_nPlayerID", i);
      for (int j = 0; j < 10; j++)
        team.with("t.m_nKillsPerOpposingTeamMember." + SHORT[j], j == (i + 5) % 10 ? 1 : 0);
      var sample = stats.sample(i, hero, team, player, "t.", "p.", a(), a(), false);
      assert sample.xp().intValue() == 520
          && sample.lh().intValue() == 14
          && sample.dn().intValue() == 2;
    }
    assert Arrays.equals(stats.scores(), new Integer[] {5, 5});
    var report = new HashMap<String, Object>();
    stats.support(report);
    assert report.containsKey("killsByOpponent");
    team.with("t.m_iTotalEarnedXP", null).with("t.m_nKillsPerOpposingTeamMember." + SHORT[9], 1);
    var missing = stats.sample(9, hero, team, player, "t.", "p.", a(), a(), false);
    assert missing.xp().intValue() == 15 && ((Object[]) stats.summary[9])[8] == null;
    report.clear();
    stats.support(report);
    assert !report.containsKey("killsByOpponent");
    var clock = new ReplayClock();
    clock.startTime = 60;
    var lives = new ReplayRespawn();
    player.with("p.m_iRespawnSeconds", 12);
    lives.trackRespawn(0, 3, "p.", player, clock);
    player.with("p.m_flLastBuybackTime", 65);
    lives.trackRespawn(0, 4, "p.", player, clock);
    lives.trackRespawn(0, 5, "p.", player, clock);
    assert lives.respawnEvents.size() == 2;
    assert Arrays.equals((Object[]) lives.respawnEvents.get(1), a(4, 0d, 0, 0, "buyback"));
    System.out.println("OK score, KDA, XP fallback, kill matrix validation and buyback order");
  }
}
