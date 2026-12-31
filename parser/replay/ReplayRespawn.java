package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.util.*;
import skadistats.clarity.model.*;

/** Merge the public countdown with independently observed buyback transitions. */
final class ReplayRespawn {
  // Source 2 broadcasts this public integer timer on CDOTA_PlayerResource, not on the hero.
  // A small transition stream keeps the frame rows and old JSON readers unchanged.
  final List<Object> respawnEvents = new ArrayList<>();
  private final Integer[] respawnPrevious = new Integer[10];
  private final double[] lastBuyback = new double[10];
  private final boolean[] boughtBack = new boolean[10];

  void trackRespawn(int slot, int tick, String pre, Entity resource, ReplayClock clock) {
    Number raw = n(resource, pre + "m_iRespawnSeconds"),
        buyback = n(resource, pre + "m_flLastBuybackTime");
    Integer seconds = raw == null || raw.intValue() < 0 ? null : raw.intValue();
    boolean cleared = seconds != null && seconds == 0, buybackNow = false;
    if (cleared) boughtBack[slot] = false;
    if (buyback != null) {
      double stamp = buyback.doubleValue();
      if (Double.isFinite(stamp)
          && stamp >= clock.startTime
          && stamp > lastBuyback[slot]
          && (seconds != null && seconds > 0
              || respawnPrevious[slot] != null && respawnPrevious[slot] > 0)) {
        buybackNow = true;
        boughtBack[slot] = !cleared;
      }
      lastBuyback[slot] = stamp;
    }
    if (boughtBack[slot]) seconds = 0;
    if (!Objects.equals(respawnPrevious[slot], seconds)) {
      respawnEvents.add(
          buybackNow
              ? a(tick, clock.seconds(), slot, seconds, "buyback")
              : a(tick, clock.seconds(), slot, seconds));
      respawnPrevious[slot] = seconds;
    }
  }
}
