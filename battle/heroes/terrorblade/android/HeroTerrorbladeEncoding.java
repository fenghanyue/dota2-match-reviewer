package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayJson.*;

import android.util.JsonReader;
import java.io.IOException;

/** Android streaming import checks for terrorblade. */
final class HeroTerrorbladeEncoding {

  static void sunders(JsonReader j, ReplayChecks limits) throws IOException {
    final String field = "sunders";
    j.beginArray();
    while (j.hasNext()) {
      if (limits.tooManyFacts()) throw invalid(field);
      j.beginArray();
      for (int i = 0; i < 14; i++) {
        int v = number(j, field);
        if (v < 0
            || i == 0 && v > 86500000
            || i == 2 && (v == 0 || v >= 16777215)
            || (i == 4 || i == 5) && v > 15) throw invalid(field);
        if (i == 1) limits.cast(v);
      }
      j.endArray();
    }
    j.endArray();
  }
}
