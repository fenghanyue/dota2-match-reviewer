package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayJson.*;

import android.util.JsonReader;
import java.io.IOException;

/** Android streaming import checks for ember_spirit. */
final class HeroEmberSpiritEncoding {

  static void remnants(JsonReader j, ReplayChecks limits) throws IOException {
    final String field = "remnants";
    int[] r = new int[8];
    j.beginArray();
    while (j.hasNext()) {
      if (limits.tooManyFacts()) throw invalid(field);
      j.beginArray();
      for (int i = 0; i < r.length; i++) r[i] = number(j, field);
      int handle = r[3];
      if (r[0] < 0
          || r[1] <= r[0]
          || r[1] > 86500000
          || r[2] < 0
          || r[2] >= 32
          || handle <= 0
          || handle >= 16777215) throw invalid(field);
      limits.player(r[2]);
      limits.through(6, "battle unit duration", r[1]);
      if (r[4] <= 0 || r[5] <= 0 || r[6] < 0 || r[6] > 2 || r[7] < 0 || r[7] > 1)
        throw invalid(field);
      j.beginArray();
      int last = -1;
      while (j.hasNext()) {
        int t = number(j, field),
            x = number(j, field),
            y = number(j, field),
            state = number(j, field);
        if (limits.tooManyPoints()
            || last < 0 && t != r[0]
            || t <= last
            || t >= r[1]
            || !insideMap(x, y)
            || state < 0
            || state > 15) throw invalid(field);
        last = t;
      }
      if (last < 0) throw invalid(field);
      j.endArray();
      if (j.hasNext()) throw invalid(field);
      j.endArray();
    }
    j.endArray();
  }
}
