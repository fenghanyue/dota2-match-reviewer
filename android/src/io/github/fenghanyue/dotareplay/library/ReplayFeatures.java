package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayJson.*;

import android.util.JsonReader;
import android.util.JsonToken;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;
import java.util.Set;

/** Collect evidence used by the library to refuse a downgrade. */
final class ReplayFeatures {
  // An outer array can be all null when the modifier table was unavailable.
  // Protect each recorded benefit, allowing a corrected stack count.
  static void permanentCapabilities(JsonReader j, Set<String> caps) throws IOException {
    j.beginArray();
    for (int slot = 0; j.hasNext(); slot++) {
      if (slot >= 32) throw new IOException("too many modifier rows");
      if (j.peek() == JsonToken.NULL) {
        j.nextNull();
        continue;
      }
      j.beginArray();
      for (int n = 0; j.hasNext(); n++) {
        if (n >= 64) throw new IOException("too many permanent modifiers");
        j.beginArray();
        String key = j.nextString();
        if (j.nextInt() > 0 && safeToken(key)) caps.add("permanentBuffs:" + slot + ":" + key);
        j.endArray();
      }
      j.endArray();
    }
    j.endArray();
  }

  // Preserve repeated kills and pickups. Avoid using the timestamp as an
  // identity, so a more precise clock or a newly identified killer can win.
  private static void countObjective(Set<String> caps, Map<String, Integer> counts, String key) {
    caps.add("objectives:" + key + ":" + counts.merge(key, 1, Integer::sum));
  }

  static void objectiveCapabilities(JsonReader j, Set<String> caps) throws IOException {
    Map<String, Integer> counts = new HashMap<>();
    j.beginArray();
    for (int index = 0; j.hasNext(); index++) {
      if (index >= 2048) throw new IOException("too many objectives");
      j.beginArray();
      int tick = j.nextInt();
      double time = j.nextDouble();
      String kind = j.nextString();
      int slot = j.nextInt();
      String detail = j.nextString();
      j.endArray();
      if (tick < 0 || time < 0 || !safeToken(kind) || !safeToken(detail)) continue;
      countObjective(caps, counts, kind);
      if (slot >= 0) countObjective(caps, counts, kind + ":hero:" + slot);
      if (kind.equals("barracks")
          || (kind.equals("roshan") && !detail.equals("0"))
          || ReplayExtras.objective(kind, detail))
        countObjective(caps, counts, kind + ":" + detail);
    }
    j.endArray();
  }

  static void frameCapabilities(JsonReader j, Set<String> caps) throws IOException {
    j.beginArray();
    if (j.hasNext()) {
      j.beginArray();
      int shape = 0;
      while (j.hasNext()) {
        if (shape++ != 2 || j.peek() != JsonToken.BEGIN_ARRAY) {
          j.skipValue();
          continue;
        }
        j.beginArray();
        while (j.hasNext()) {
          if (j.peek() != JsonToken.BEGIN_ARRAY) {
            j.skipValue();
            continue;
          }
          j.beginArray();
          int i = 0;
          while (j.hasNext()) {
            if (j.peek() == JsonToken.BEGIN_ARRAY) {
              if (i == 19) caps.add("neutral");
              if (i == 20) caps.add("hero20");
              if (i == 21) caps.add("hero21");
              if (i == 22) caps.add("hero22");
            }
            ++i;
            j.skipValue();
          }
          j.endArray();
        }
        j.endArray();
      }
      j.endArray();
    }
    while (j.hasNext()) j.skipValue();
    j.endArray();
  }
}
