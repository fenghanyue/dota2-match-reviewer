package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayJson.*;

import android.util.JsonReader;
import java.io.IOException;

/** Android streaming import checks for undying. */
final class HeroUndyingEncoding {

  static void deathTombs(JsonReader j, ReplayChecks limits) throws IOException {
    final String field = "deathTombs";
    j.beginArray();
    while (j.hasNext()) {
      if (limits.tooManyFacts()) throw invalid(field);
      j.beginArray();
      int from = number(j, field),
          end = number(j, field),
          tick = number(j, field),
          actor = number(j, field);
      int handle = number(j, field),
          x = number(j, field),
          y = number(j, field),
          nominal = number(j, field);
      int unitMask = number(j, field), serial = number(j, field);
      if (from < 0
          || end <= from
          || end > 86500000
          || actor < 0
          || actor >= 32
          || handle <= 0
          || handle >= 16777215
          || x < 0
          || x > 32768
          || y < 0
          || y > 32768
          || nominal < -1
          || nominal > 86500000
          || unitMask < 0
          || unitMask > 15) throw invalid(field);
      if (tick <= 0 || serial <= 0 || nominal <= 0 || !insideMap(x, y)) throw invalid(field);
      limits.through(17, "deathTombs duration", end);
      limits.player(actor);
      int previous = from;
      j.beginArray();
      while (j.hasNext()) {
        if (limits.tooManyPoints()) throw invalid(field);
        int t = number(j, field),
            px = number(j, field),
            py = number(j, field),
            mask = number(j, field);
        if (t < previous
            || t >= end
            || px < 0
            || px > 32768
            || py < 0
            || py > 32768
            || mask < 0
            || mask > 15
            || !insideMap(px, py)) throw invalid(field);
        previous = t;
      }
      j.endArray();
      j.endArray();
    }
    j.endArray();
  }
}
