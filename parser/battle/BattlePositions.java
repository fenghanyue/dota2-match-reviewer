package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.io.IOException;
import java.util.*;

/** Ordered position samples and cuts. Owners provide corrections and speed observations. */
final class BattlePositions {
  private final BattleJournal journal;

  BattlePositions(BattleJournal journal) {
    this.journal = journal;
    for (int i = 0; i < 10; i++) {
      paths[i] = new Path(journal);
      life.add(new ArrayList<>());
    }
  }

  final Path[] paths = new Path[10];
  final List<List<Integer>> life = new ArrayList<>();
  final Point[] previous = new Point[10];
  final int[] previousHeroHandle = new int[10], previousHeroMask = new int[10];
  final boolean[] previousHeroAlive = new boolean[10];
  final Set<Integer> instantCuts = new HashSet<>();
  private final Point[] correction = new Point[10];

  void replace(int slot, Point point) {
    correction[slot] = point;
  }

  Point next(int slot, Point observed) {
    Point value = correction[slot];
    correction[slot] = null;
    return value != null ? value : observed;
  }

  void clearPacket() {
    instantCuts.clear();
    Arrays.fill(correction, null);
  }

  // Delta triples on the elapsed clock. Negative dt encodes a discontinuity.
  // Compact only collinear segments and short stationary runs. A point just
  // before a change in visibility, life, or a blink is never interpolated.
  static final class Path {
    private final BattleJournal journal;

    Path(BattleJournal journal) {
      this.journal = journal;
    }

    final List<Integer> data = new ArrayList<>();
    int lastTime, x, y, priorTime, priorX, priorY, oldMask = -1;
    boolean lastBreak = true;
    float speedHint;

    void at(int time, Point p, int mask, boolean split) throws IOException {
      if (p == null) {
        oldMask = -1;
        return;
      }
      int dt = time - lastTime;
      if (!data.isEmpty() && dt <= 0) return;
      int px = p.ix(), py = p.iy();
      boolean cut =
          split
              || oldMask != mask
              || dt > 170
              || Math.hypot(px - x, py - y)
                  > Math.max(150, dt * Math.max(2.5, speedHint / 1000d + .1));
      oldMask = mask;
      int size = data.size();
      if (size >= 6 && !cut && !lastBreak && time - priorTime <= 140) {
        double part = (double) (lastTime - priorTime) / (time - priorTime);
        if (Math.abs(x - priorX - (px - priorX) * part) < 1
            && Math.abs(y - priorY - (py - priorY) * part) < 1) {
          data.set(size - 3, time - priorTime);
          data.set(size - 2, px - priorX);
          data.set(size - 1, py - priorY);
          x = px;
          y = py;
          lastTime = time;
          return;
        }
      }
      journal.point();
      data.add(cut ? -dt - 1 : dt);
      data.add(px - x);
      data.add(py - y);
      priorTime = lastTime;
      priorX = x;
      priorY = y;
      x = px;
      y = py;
      lastTime = time;
      lastBreak = cut;
    }
  }
}
