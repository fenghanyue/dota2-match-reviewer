package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.util.*;
import skadistats.clarity.model.*;

/** Own the game clock. Deliver the packet with the closing timestamp exactly once. */
final class ReplayClock {
  int startTick = -1, endTick = -1, previousTick, pausedTicks, pauseStart = -1;
  int pausesAtStart = -1;
  double tickMs = 1000d / 30, startTime = Double.NaN, endTime = Double.NaN, estimatedClock;
  boolean active;

  final List<Object> pauses = new ArrayList<>();
  private boolean paused;

  enum Packet {
    PREGAME,
    LIVE,
    ENDED
  }

  Packet advance(int t, double millisPerTick, Entity rules) {
    Number gt0 = n(rules, "m_pGameRules.m_flGameStartTime"),
        gt1 = n(rules, "m_pGameRules.m_flGameEndTime");
    if (gt0 == null || gt0.doubleValue() <= 0) return Packet.PREGAME;
    if (millisPerTick > 20 && millisPerTick < 60) tickMs = millisPerTick;
    if (startTick < 0) {
      startTick = t;
      startTime = gt0.doubleValue();
      previousTick = t;
      active = true;
    }
    if (!active) return Packet.ENDED;
    paused = Boolean.TRUE.equals(p(rules, "m_pGameRules.m_bGamePaused"));
    updateClock(t, paused, integer(n(rules, "m_pGameRules.m_nTotalPausedTicks"), -1));
    if (gt1 != null && gt1.doubleValue() > startTime) {
      endTick = t;
      endTime = gt1.doubleValue();
      active = false;
      estimatedClock = endTime - startTime;
    }

    return Packet.LIVE;
  }

  boolean paused() {
    return paused;
  }

  double seconds() {
    return Math.round(estimatedClock * 1000) / 1000d;
  }

  int millis() {
    return (int) Math.round(estimatedClock * 1000);
  }

  // The pause flag arrives in snapshots. Counting only the gaps between
  // those snapshots loses a tick on some pauses and gains one on others.
  // Re-anchor at the server's cumulative count on unpause. Pre-game pauses
  // are already outside the elapsed match clock.
  void updateClock(int t, boolean paused, int total) {
    if (t == startTick) pausesAtStart = total;
    if (paused) {
      pausedTicks += Math.max(0, t - previousTick);
      if (pauseStart < 0) pauseStart = t;
    } else {
      if (pauseStart >= 0) {
        pauses.add(a(pauseStart, t));
        pauseStart = -1;
      }
      if (pausesAtStart >= 0 && total >= pausesAtStart && total - pausesAtStart <= t - startTick)
        pausedTicks = total - pausesAtStart;
    }
    previousTick = t;
    estimatedClock = Math.max(estimatedClock, (t - startTick - pausedTicks) * tickMs / 1000);
  }
}
