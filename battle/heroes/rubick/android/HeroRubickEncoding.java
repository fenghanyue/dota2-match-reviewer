package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayJson.*;

import android.util.JsonReader;
import java.io.IOException;

/** Android streaming import checks for rubick. */
final class HeroRubickEncoding {

  static void spellSteals(JsonReader j, ReplayChecks limits) throws IOException {
    rubickEvents(j, "spellSteals", limits);
  }

  static void fadeBolts(JsonReader j, ReplayChecks limits) throws IOException {
    rubickEvents(j, "fadeBolts", limits);
  }

  private static void rubickEvents(JsonReader j, String field, ReplayChecks limits)
      throws IOException {
    boolean steal = field.equals("spellSteals");
    j.beginArray();
    while (j.hasNext()) {
      if (limits.tooManyFacts()) throw invalid(field);
      j.beginArray();
      int at = number(j, field),
          cast = number(j, field),
          a = number(j, field),
          b = number(j, field);
      int x = number(j, field), y = number(j, field);
      if (at < 0 || at > 86500000 || cast < 0 || b <= 0 || b >= 16777215) throw invalid(field);
      limits.cast(cast);
      if (steal) {
        if (a < 0 || x <= 0 || y <= 0) throw invalid(field);
        limits.name(a);
      } else {
        if (a <= 0 || a >= 16777215 || a == b || x < -1 || y < -1 || x >= 32 || y >= 32)
          throw invalid(field);
        limits.player(Math.max(x, y));
        for (int i = 0; i < 6; i++) {
          int value = number(j, field);
          if (i < 4 ? value <= 0 || value >= 32768 : value < 0 || value > 15) throw invalid(field);
        }
      }
      j.endArray();
    }
    j.endArray();
  }
}
