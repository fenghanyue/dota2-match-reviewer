package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayJson.*;

import android.util.JsonReader;
import java.io.IOException;

/** Android streaming import checks for dazzle. */
final class HeroDazzleEncoding {

  static void dazzleProjection(JsonReader j, ReplayChecks limits) throws IOException {
    String field = "dazzleProjection";
    j.beginArray();
    while (j.hasNext()) {
      if (limits.tooManyFacts()) throw invalid(field);
      j.beginArray();
      int from = number(j, field), end = number(j, field), actor = number(j, field);
      int body = number(j, field),
          soul = number(j, field),
          phase = number(j, field),
          normal = number(j, field);
      if (from < 0
          || end <= from
          || end > 86500000
          || actor < 0
          || actor >= 32
          || body <= 0
          || body >= 16777215
          || soul <= 0
          || soul >= 16777215
          || body == soul
          || phase < 0
          || phase > 2
          || normal <= 0
          || normal > 86500000) throw invalid(field);
      limits.player(actor);
      limits.through(9, "dazzleProjection duration", end);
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
