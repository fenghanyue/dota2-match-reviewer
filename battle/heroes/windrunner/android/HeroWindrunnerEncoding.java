package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayJson.*;

import android.util.JsonReader;
import java.io.IOException;

/** Android streaming import checks for windrunner. */
final class HeroWindrunnerEncoding {

  static void windTargets(JsonReader j, ReplayChecks limits) throws IOException {
    final String field = "windTargets";
    j.beginArray();
    while (j.hasNext()) {
      if (limits.tooManyFacts()) throw invalid(field);
      j.beginArray();
      int from = number(j, field),
          end = number(j, field),
          cast = number(j, field),
          kind = number(j, field);
      int a = number(j, field), first = number(j, field), serial = number(j, field);
      int b = number(j, field), second = number(j, field), otherSerial = number(j, field);
      if (from < 0
          || end <= from
          || end > 86500000
          || cast < 0
          || kind < 0
          || kind > 2
          || a <= 0
          || a >= 16777215
          || b >= 16777215
          || a == b
          || serial <= 0
          || first < -1
          || first >= 32
          || second < -1
          || second >= 32
          || (kind == 0 ? b != 0 || second != -1 : b <= 0)
          || (kind == 1 ? otherSerial <= 0 : otherSerial != 0)
          || kind == 2 && first < 0) throw invalid(field);
      limits.cast(cast);
      limits.player(Math.max(first, second));
      limits.through(7, "windTargets duration", end);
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
