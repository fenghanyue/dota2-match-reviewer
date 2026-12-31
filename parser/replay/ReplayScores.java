package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.util.*;
import skadistats.clarity.model.*;

/** Advance scores only when both teams have a complete set of player counters. */
final class ReplayScores {
  int previousRadScore = -1, previousDireScore = -1;

  final List<Object> scoreEvents = new ArrayList<>();
  private int scorePlayers, radScore, direScore;

  void reset() {
    scorePlayers = 0;
    radScore = 0;
    direScore = 0;
  }

  void observe(int team, Entity resource, String playerPre) {
    Number kills = n(resource, playerPre + "m_iKills");
    if (kills != null) {
      scorePlayers++;
      if (team == 2) radScore += kills.intValue();
      else direScore += kills.intValue();
    }
  }

  boolean changed(int t, ReplayClock clock) {
    if (scorePlayers == 10 && (radScore != previousRadScore || direScore != previousDireScore)) {
      scoreEvents.add(a(t, clock.seconds(), radScore, direScore));
      previousRadScore = radScore;
      previousDireScore = direScore;

      return true;
    }
    return false;
  }
}
