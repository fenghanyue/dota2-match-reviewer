package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayJson.*;

import android.util.JsonReader;
import java.io.IOException;

/** Android streaming import checks for phoenix. */
final class HeroPhoenixEncoding {

  static void phoenixCues(JsonReader j, ReplayChecks limits) throws IOException {
    final String field = "phoenixCues";
    j.beginArray();
    int rows = 0;
    while (j.hasNext()) {
      if (limits.tooManyFacts() || ++rows > 20000) throw invalid(field);
      j.beginArray();
      int from = number(j, field),
          end = number(j, field),
          kind = number(j, field),
          cast = number(j, field);
      int actor = number(j, field),
          handle = number(j, field),
          normal = number(j, field),
          radius = number(j, field);
      int other = number(j, field), result = number(j, field);
      if (from < 0
          || end <= from
          || end > 86500000
          || kind < 0
          || kind > 5
          || cast < -1
          || cast < 0 && kind != 1
          || actor < 0
          || actor >= 32
          || handle <= 0
          || handle >= 16777215
          || normal < 0
          || normal > 15000
          || radius < 0
          || radius > 4000
          || other < -1
          || other >= 32
          || other == actor
          || other >= 0 && (kind < 2 || kind == 3)
          || result < 0
          || result > 3
          || kind != 0 && result != 0
          || ((kind == 0 || kind == 2) != (normal > 0))
          || radius == 0 && (kind == 2 || kind == 3 || kind == 4)) throw invalid(field);
      limits.player(Math.max(actor, other));
      limits.cast(cast);
      limits.through(13, "phoenixCues duration", end);
      j.beginArray();
      int previous = from - 1, observations = 0;
      while (j.hasNext()) {
        if (limits.tooManyPoints()) throw invalid(field);
        int time = number(j, field),
            x = number(j, field),
            y = number(j, field),
            vis = number(j, field);
        int a = number(j, field), b = number(j, field);
        if (time <= previous
            || time >= end
            || !insideMap(x, y)
            || vis < 0
            || vis > 15
            || !(kind == 1
                ? insideMap(a, b)
                : kind == 2 ? a > 0 && b >= a && b <= 1000 : a == 0 && b == 0))
          throw invalid(field);
        previous = time;
        observations++;
      }
      j.endArray();
      if (observations == 0 || j.hasNext()) throw invalid(field);
      j.endArray();
    }
    j.endArray();
  }
}
