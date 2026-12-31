package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayJson.*;

import android.util.JsonReader;
import android.util.JsonToken;
import java.io.IOException;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Set;

/** Validate compressed public unit positions, lifetimes and time buckets. */
final class ReplayCreepEncoding {
  // Match the player's half-open lifetimes, point limit and 15 s time index.
  // Keep only the previous end for each handle, not the paths themselves.
  static void read(JsonReader j, ReplayChecks limits) throws IOException {
    Set<String> seen = new HashSet<>();
    HashMap<Integer, Integer> ends = new HashMap<>();
    int count = 0, largest = -1, tracks = 0, samples = 0, refs = 0;
    j.beginObject();
    while (j.hasNext()) {
      String field = j.nextName();
      if (!seen.add(field)) throw invalid("duplicate creeps field");
      switch (field) {
        case "version":
          if (number(j, field) != 1) throw invalid("creeps version");
          break;
        case "names":
          j.beginArray();
          while (j.hasNext()) {
            if (++count > 1024
                || j.peek() != JsonToken.STRING
                || !j.nextString().matches("[a-z0-9_]{1,96}")) throw invalid("creeps names");
          }
          j.endArray();
          break;
        case "tracks":
          j.beginArray();
          while (j.hasNext()) {
            j.beginArray();
            int handle = number(j, field),
                index = number(j, field),
                kind = number(j, field),
                team = number(j, field),
                end = number(j, field);
            if (++tracks > 50000
                || handle <= 0
                || handle >= 16777215
                || index < 0
                || kind < 0
                || kind > 7
                || (kind < 4 ? team != 2 && team != 3 : team != 4)
                || end <= 0
                || end > 86400001
                || !j.hasNext()) throw invalid("creeps track");
            largest = Math.max(largest, index);
            limits.through(14, "creeps duration", end);
            long t = 0, x = 0, y = 0;
            boolean first = true;
            while (j.hasNext()) {
              int dt = number(j, field);
              if (first) {
                Integer previous = ends.put(handle, end);
                if (dt < 0 || dt >= end || previous != null && previous > dt)
                  throw invalid("creeps start");
                refs += (end - 1) / 15000 - dt / 15000 + 1;
                first = false;
              } else if (dt == 0) throw invalid("creeps time");
              t += Math.abs((long) dt);
              x += number(j, field);
              y += number(j, field);
              int hp = number(j, field);
              if (++samples > 1200000
                  || refs > 250000
                  || t >= end
                  || x <= 0
                  || x >= 32768
                  || y <= 0
                  || y >= 32768
                  || hp < 1
                  || hp > 100) throw invalid("creeps position or health");
            }
            j.endArray();
          }
          j.endArray();
          break;
        default:
          throw invalid("creeps field");
      }
    }
    j.endObject();
    if (seen.size() != 3 || largest >= count) throw invalid("creeps references");
  }
}
