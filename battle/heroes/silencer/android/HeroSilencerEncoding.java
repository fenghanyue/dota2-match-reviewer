package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayJson.*;

import android.util.JsonReader;
import java.io.IOException;

/** Android streaming import checks for silencer. */
final class HeroSilencerEncoding {

  static void silencerStates(JsonReader j, ReplayChecks limits) throws IOException {
    final String field = "silencerStates";
    j.beginArray();
    while (j.hasNext()) {
      if (limits.tooManyFacts()) throw invalid(field);
      j.beginArray();
      int from = number(j, field), end = number(j, field), kind = number(j, field);
      int target = number(j, field),
          actor = number(j, field),
          parent = number(j, field),
          serial = number(j, field);
      int duration = number(j, field),
          mask = number(j, field),
          sourceMask = number(j, field),
          copy = number(j, field);
      if (from < 0
          || end <= from
          || end > 86500000
          || kind < 0
          || kind > 3
          || target < 0
          || target >= 32
          || actor < 0
          || actor >= 32
          || actor == target
          || parent <= 0
          || parent >= 16777215
          || serial < 0
          || duration < -1
          || duration > 86500000
          || mask < 0
          || mask > 15
          || sourceMask < 0
          || sourceMask > 15
          || copy < 0
          || copy > 1) throw invalid(field);
      limits.player(Math.max(target, actor));
      limits.through(11, "silencerStates duration", end);
      j.beginArray();
      int previous = from, observations = 0;
      while (j.hasNext()) {
        if (copy != 1 || limits.tooManyPoints()) throw invalid(field);
        int time = number(j, field),
            x = number(j, field),
            y = number(j, field),
            vis = number(j, field);
        if (time < previous
            || time >= end
            || x <= 0
            || x >= 32768
            || y <= 0
            || y >= 32768
            || vis < 0
            || vis > 15) throw invalid(field);
        previous = time;
        observations++;
      }
      j.endArray();
      if (copy == 1 && observations == 0 || j.hasNext()) throw invalid(field);
      j.endArray();
    }
    j.endArray();
  }
}
