package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayIO.SizeLimit;

import java.io.IOException;
import java.util.*;

/** One decoder's map-unit dictionary, point budget and compressed tracks in creation order. */
final class ReplayMapTracks {
  private final Map<String, Integer> names = new LinkedHashMap<>();
  private final List<List<Integer>> tracks = new ArrayList<>();
  private int points;

  Track start(int handle, String key, int kind, int team) throws SizeLimit {
    int index = names.computeIfAbsent(key, k -> names.size());
    if (index >= 1024 || tracks.size() >= 50000) throw new SizeLimit();
    return new Track(handle, index, kind, team);
  }

  Map<String, Object> finish() {
    tracks.removeIf(row -> row.get(4) <= row.get(5));
    Map<String, Object> result = new LinkedHashMap<>();
    result.put("version", 1);
    result.put("names", names.keySet());
    result.put("tracks", tracks);
    return result;
  }

  // A row holds a full entity handle, definition, kind, team, exclusive end,
  // then absolute t,x,y,hp% and delta-t,dx,dy,hp%. Negative dt starts a jump.
  // Maintain the intersection of allowed slopes from the last written point.
  // When either axis leaves it, the previous point closes a valid segment.
  final class Track {
    final List<Integer> row = new ArrayList<>();
    int anchor = -1, ax, ay, last = -1, lx, ly, health;
    double minX, maxX, minY, maxY;

    Track(int handle, int index, int kind, int team) {
      Collections.addAll(row, handle, index, kind, team, 0);
      tracks.add(row);
    }

    void emit(int t, int x, int y, int hp, boolean jump) throws IOException {
      if (t <= anchor) return;
      if (++points > 1200000) throw new SizeLimit();
      row.add(anchor < 0 ? t : jump ? anchor - t : t - anchor);
      row.add(x - ax);
      row.add(y - ay);
      row.add(hp);
      anchor = t;
      ax = x;
      ay = y;
      minX = minY = Double.NEGATIVE_INFINITY;
      maxX = maxY = Double.POSITIVE_INFINITY;
    }

    void flush() throws IOException {
      emit(last, lx, ly, health, false);
    }

    void sample(int prior, int t, int x, int y, int hp) throws IOException {
      if (last >= t) return;
      if (last < 0) emit(t, x, y, hp, false);
      else {
        if (x == lx && y == ly && hp == health) return;
        // Movement normally updates every one or two 30 Hz ticks.
        // Hold the last position through any longer pause, even
        // after a health change just before movement resumes.
        boolean idle = t - last > 70 && prior > last && (x != lx || y != ly);
        if (idle && prior < t) {
          flush();
          emit(prior, lx, ly, health, false);
        }
        // Resume can share the previous tick's clock. Hold until
        // this packet, then step to its position. Emitting two
        // anchors at t would divide by zero and lose later turns.
        boolean jump =
            (idle && prior >= t)
                || Math.hypot(x - lx, y - ly) > Math.max(128, (t - Math.max(prior, last)) * 2.5);
        if (jump || hp != health) {
          flush();
          emit(t, x, y, hp, jump);
        } else {
          double dt = t - anchor, vx = (x - ax) / dt, vy = (y - ay) / dt;
          if (vx < minX || vx > maxX || vy < minY || vy > maxY) {
            flush();
            dt = t - anchor;
            vx = (x - ax) / dt;
            vy = (y - ay) / dt;
          }
          double tolerance = 5 / dt;
          minX = Math.max(minX, vx - tolerance);
          maxX = Math.min(maxX, vx + tolerance);
          minY = Math.max(minY, vy - tolerance);
          maxY = Math.min(maxY, vy + tolerance);
        }
      }
      last = t;
      lx = x;
      ly = y;
      health = hp;
    }

    void close(int end) throws IOException {
      // A frozen clock or the authoritative end time may replace
      // one or more previous estimates. Drop the whole invalid tail.
      if (last < end) flush();
      while (anchor >= end && row.size() > 9) {
        int i = row.size() - 4;
        anchor -= Math.abs(row.get(i));
        row.subList(i, i + 4).clear();
      }
      row.set(4, end);
    }
  }
}
