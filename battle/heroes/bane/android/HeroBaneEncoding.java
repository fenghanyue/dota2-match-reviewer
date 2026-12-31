package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayJson.*;

import android.util.JsonReader;
import java.io.IOException;

/** Android streaming import checks for bane. */
final class HeroBaneEncoding {

  static void baneStates(JsonReader j, ReplayChecks limits) throws IOException {
    final String field = "baneStates";
    j.beginArray();
    while (j.hasNext()) {
      if (limits.tooManyFacts()) throw invalid(field);
      j.beginArray();
      int from = number(j, field),
          end = number(j, field),
          cast = number(j, field),
          kind = number(j, field);
      int target = number(j, field),
          unit = number(j, field),
          source = number(j, field),
          ability = number(j, field);
      int serial = number(j, field),
          normal = number(j, field),
          dx = number(j, field),
          dy = number(j, field),
          old = number(j, field);
      if (from < 0
          || end <= from
          || end > 86500000
          || cast < 0
          || kind < 0
          || kind > 3
          || target < -1
          || target >= 32
          || unit <= 0
          || unit >= 16777215
          || source <= 0
          || source >= 16777215
          || ability <= 0
          || ability >= 16777215
          || serial < 0
          || normal <= 0
          || normal > 86500000
          || dx < -32768
          || dx > 32768
          || dy < -32768
          || dy > 32768
          || old < 0
          || old >= 16777215
          || old == unit
          || kind != 0 && (dx != 0 || dy != 0 || old != 0)) throw invalid(field);
      limits.cast(cast);
      limits.player(target);
      limits.through(2, "baneStates duration", end);
      pairedTrack(j, limits, field, from, end);
      j.endArray();
    }
    j.endArray();
  }

  // Both endpoints are sampled together, with independent vision masks.
  private static void pairedTrack(
      JsonReader j, ReplayChecks limits, String field, int from, int end) throws IOException {
    j.beginArray();
    int previous = from, observations = 0;
    while (j.hasNext()) {
      if (limits.tooManyPoints()) throw invalid(field);
      int time = number(j, field);
      if (time < previous || time >= end || observations == 0 && time != from) throw invalid(field);
      for (int i = 0; i < 2; i++) {
        int x = number(j, field), y = number(j, field), mask = number(j, field);
        if (x <= 0 || x >= 32768 || y <= 0 || y >= 32768 || mask < 0 || mask > 15)
          throw invalid(field);
      }
      observations++;
      previous = time;
    }
    j.endArray();
    if (observations == 0 || j.hasNext()) throw invalid(field);
  }
}
