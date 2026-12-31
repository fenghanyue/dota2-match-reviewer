package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayJson.*;

import android.util.JsonReader;
import android.util.JsonToken;
import java.io.IOException;

/** Android streaming import checks for monkey_king. */
final class HeroMonkeyKingEncoding {

  static void heroMarks(JsonReader j, ReplayChecks limits) throws IOException {
    read(j, "heroMarks", true, limits);
  }

  static void swaps(JsonReader j, ReplayChecks limits) throws IOException {
    read(j, "swaps", false, limits);
  }

  private static void read(JsonReader j, String field, boolean mark, ReplayChecks limits)
      throws IOException {
    boolean swap = !mark;
    int width = mark ? 4 : 8;
    j.beginArray();
    while (j.hasNext()) {
      if (limits.tooManyFacts() || j.peek() != JsonToken.BEGIN_ARRAY) throw invalid(field);
      j.beginArray();
      int start = -1;
      for (int col = 0; col < width; col++) {
        double value = decimal(j, field);
        if (col == 0 && (value < 0 || value > 86500000 || value != (int) value))
          throw invalid(field);
        if (col == 0) start = (int) value;
        if (col == 1
            && (value != (int) value
                || value <= start
                || value > 86500000
                || swap && value - start > 1500)) throw invalid(field);
        if (col == (mark ? 2 : 3)) {
          if (value != (int) value || value < 0 || value >= 32) throw invalid(field);
          limits.player((int) value);
        }
        if (mark && col == 3 && value != 0 && value != 1
            || swap && col >= 4 && (value <= 0 || value >= 32768)) throw invalid(field);

        if (swap && col == 2) {
          if (value != (int) value || value < 0) throw invalid(field);
          limits.cast((int) value);
        }
      }
      if (j.hasNext()) throw invalid(field);
      j.endArray();
    }
    j.endArray();
  }
}
