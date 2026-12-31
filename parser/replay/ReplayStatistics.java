package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.util.*;
import skadistats.clarity.model.*;

/** Team-data order, earned XP, last hits, denies and validated final kill matrix. */
final class ReplayStatistics {
  final Object[] support = new Object[10];
  private final Integer[][] opponentKills = new Integer[10][10];

  final Object[] summary = new Object[10];
  private final ReplayRoster roster;

  ReplayStatistics(ReplayRoster roster) {
    this.roster = roster;
  }

  record Sample(
      Number net,
      Number xp,
      Number k,
      Number d,
      Number assists,
      Number lvl,
      Number lh,
      Number dn) {}

  Sample sample(
      int i,
      Entity e,
      Entity data,
      Entity resource,
      String teamPre,
      String pre,
      Object[] inventory,
      Object[] neutral,
      boolean active) {
    Number net = n(data, teamPre + "m_iNetWorth"),
        xp = n(data, teamPre + "m_iTotalEarnedXP"),
        lh = n(data, teamPre + "m_iLastHitCount"),
        dn = n(data, teamPre + "m_iDenyCount");
    Number earnedXp = xp;
    if (xp == null) xp = n(e, "m_iCurrentXP");
    Number k = n(resource, pre + "m_iKills"),
        d = n(resource, pre + "m_iDeaths"),
        as = n(resource, pre + "m_iAssists"),
        lvl = n(e, "m_iCurrentLevel");
    Number gold = n(data, teamPre + "m_iTotalEarnedGold");
    summary[i] =
        a(
            lvl,
            k,
            d,
            as,
            net,
            lh,
            dn,
            gold,
            earnedXp,
            n(data, teamPre + "m_flHeroDamage"),
            n(data, teamPre + "m_flTowerDamage"),
            n(data, teamPre + "m_fHealing"),
            inventory,
            neutral);
    if (!active) finalTeamStats(i, e, data, teamPre);

    return new Sample(net, xp, k, d, as, lvl, lh, dn);
  }

  private void finalTeamStats(int slot, Entity hero, Entity data, String prefix) {
    int playerId = integer(n(hero, "m_iPlayerID"), -1);
    if (playerId < 0 || playerId != integer(n(data, prefix + "m_nPlayerID"), -1)) return;
    support[slot] =
        a(
            n(data, prefix + "m_iObserverWardsPlaced"),
            n(data, prefix + "m_iSentryWardsPlaced"),
            n(data, prefix + "m_iWardsDestroyed"),
            n(data, prefix + "m_iGoldSpentOnSupport"),
            n(data, prefix + "m_iSmokesUsed"));
    // The vector uses global player slots, independent of the raw player IDs.
    for (int j = 0; j < roster.heroNames.length; j++)
      opponentKills[slot][j] =
          integer(n(data, prefix + "m_nKillsPerOpposingTeamMember." + SHORT[j]), -1);
  }

  private boolean validKillMatrix() {
    long[] deaths = new long[roster.heroNames.length];
    for (int i = 0; i < roster.heroNames.length; i++) {
      if (!(summary[i] instanceof Object[] stats)) return false;
      long count = 0;
      for (int j = 0; j < roster.heroNames.length; j++) {
        Integer k = opponentKills[i][j];
        if (k == null || k < 0 || k > 0 && Objects.equals(roster.teams[i], roster.teams[j]))
          return false;
        count += k;
        deaths[j] += k;
      }
      if (count != integer(stats[1], -1)) return false;
    }
    // Some deaths, e.g. a neutral creep kill, are credited to neither team.
    for (int j = 0; j < roster.heroNames.length; j++)
      if (deaths[j] > integer(((Object[]) summary[j])[2], -1)) return false;
    return true;
  }

  Object[] kda() {
    Object[] out = new Object[summary.length];
    for (int i = 0; i < out.length; i++) {
      if (!(summary[i] instanceof Object[] stats)) continue;
      if (integer(stats[1], -1) >= 0 && integer(stats[2], -1) >= 0 && integer(stats[3], -1) >= 0)
        out[i] = a(stats[1], stats[2], stats[3]);
    }
    return out;
  }

  Integer[] scores() {
    Integer[] scores = {0, 0};
    for (int i = 0; i < 10; i++)
      if (summary[i] != null && roster.teams[i] instanceof Number) {
        int j = integer(roster.teams[i], 2) - 2;
        scores[j] += integer(((Object[]) summary[i])[1], 0);
      }

    return scores;
  }

  void support(Map<String, Object> result) {
    result.put("support", support);
    if (validKillMatrix()) result.put("killsByOpponent", opponentKills);
  }
}
