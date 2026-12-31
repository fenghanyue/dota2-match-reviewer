package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayJson.*;

import android.util.JsonReader;
import android.util.JsonToken;
import java.io.IOException;

/** Android streaming import checks for item_aegis. */
final class ItemAegisEncoding {

  static void shields(JsonReader j, ReplayChecks limits) throws IOException {
    final String field = "shields";

    j.beginArray();
    while (j.hasNext()) {
      if (limits.tooManyFacts() || j.peek() != JsonToken.BEGIN_ARRAY) throw invalid(field);
      j.beginArray();
      double v = decimal(j, field);
      if (v < 0 || v > 86500000 || v != (int) v) throw invalid(field);
      for (int k = 1; k < 8; k++) decimal(j, field);
      if (j.hasNext()) throw invalid(field);
      j.endArray();
    }
    j.endArray();
  }

  static boolean detail(String detail) {
    return "pickup".equals(detail);
  }
}
