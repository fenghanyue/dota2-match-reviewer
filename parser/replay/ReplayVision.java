package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.util.*;
import skadistats.clarity.model.*;

/**
 * Never synthesize enemy inventory. Each team sees only the last snapshot allowed by its own raw
 * mask.
 */
final class ReplayVision {
  private final int[] previousMask = new int[10], seenR = new int[10], seenD = new int[10];
  private final Object[][] lastSeen = new Object[10][2];

  private final ReplayEntities raw;

  ReplayVision(ReplayEntities raw) {
    this.raw = raw;
    Arrays.fill(previousMask, -1);
    Arrays.fill(seenR, -1);
    Arrays.fill(seenD, -1);
  }

  int mask(int slot) {
    return previousMask[slot];
  }

  int visibility(Entity e) {
    int ix = e.getIndex();
    String k = "m_bNPCVisibleState." + SHORT[ix >>> 6];
    Number r = n(raw.radiant, k), d = n(raw.dire, k);
    long bit = 1L << (ix & 63);
    return (r != null ? 4 + ((r.longValue() & bit) != 0 ? 1 : 0) : 0)
        + (d != null ? 8 + ((d.longValue() & bit) != 0 ? 2 : 0) : 0);
  }

  boolean observe(int i, int t, Entity e, ReplayEquipment equipment) {
    int m = visibility(e);
    if ((m & 5) == 5 || (m & 10) == 10) {
      Object[] known = equipment.lastSeen(t, e);
      if ((m & 5) == 5) {
        seenR[i] = t;
        lastSeen[i][0] = known;
      }
      if ((m & 10) == 10) {
        seenD[i] = t;
        lastSeen[i][1] = known;
      }
    }

    boolean changed = m != previousMask[i];
    previousMask[i] = m;
    return changed;
  }

  Object[] times(int i) {
    return a(seenR[i], seenD[i]);
  }

  Object[] lastKnown(int i) {
    return a(
        (previousMask[i] & 5) == 4 ? lastSeen[i][0] : null,
        (previousMask[i] & 10) == 8 ? lastSeen[i][1] : null);
  }
}
