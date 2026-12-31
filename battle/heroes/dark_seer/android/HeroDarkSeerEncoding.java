package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayJson.*;

import android.util.JsonReader;
import java.io.IOException;

/** Android streaming import checks for dark_seer. */
final class HeroDarkSeerEncoding {

  static void seerUnits(JsonReader j, ReplayChecks limits) throws IOException {
    String field = "seerUnits";
    j.beginArray();
    while (j.hasNext()) {
      if (limits.tooManyFacts()) throw invalid(field);
      j.beginArray();
      int from = number(j, field), end = number(j, field), type = number(j, field);
      int actor = number(j, field), target = number(j, field);
      if (from < 0
          || end <= from
          || end > 86500000
          || type < 0
          || type > 6
          || actor < 0
          || target < 0 && (target != -1 || type != 0 && type != 4)) throw invalid(field);
      limits.player(Math.max(actor, target));
      for (int k = 0; k < 3; k++) {
        int handle = number(j, field);
        if (handle <= 0 || handle >= 16777215) throw invalid(field);
      }
      // A final Surge patch carries its own full duration, even if
      // the match ended while the patch was still fading.
      limits.through(3, "seerUnits duration", type == 4 ? from : end);
      int serial = number(j, field), value = number(j, field);
      if (serial <= 0 || value < 0 || value >= 16777215 || type == 4 && (value < 1 || value > 1000))
        throw invalid(field);
      int last = from;
      j.beginArray();
      if (!j.hasNext()) throw invalid(field);
      while (j.hasNext()) {
        int t = number(j, field),
            x = number(j, field),
            y = number(j, field),
            mask = number(j, field);
        if (limits.tooManyPoints()
            || t < last
            || t > end
            || x < 0
            || x > 32768
            || y < 0
            || y > 32768
            || mask < 0
            || mask > 15) throw invalid(field);
        last = t;
      }
      j.endArray();
      j.endArray();
    }
    j.endArray();
  }
}
