package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayJson.*;

import android.util.JsonReader;
import java.io.IOException;

/** Android streaming import checks for medusa. */
final class HeroMedusaEncoding {

  static void medusaGaze(JsonReader j, ReplayChecks limits) throws IOException {
    final String field = "medusaGaze";
    j.beginArray();
    while (j.hasNext()) {
      if (limits.tooManyFacts()) throw invalid(field);
      j.beginArray();
      int from = number(j, field), end = number(j, field), kind = number(j, field);
      int target = number(j, field),
          actor = number(j, field),
          parent = number(j, field),
          caster = number(j, field);
      int serial = number(j, field), source = number(j, field), length = number(j, field);
      int targetMask = number(j, field), sourceMask = number(j, field), radius = number(j, field);
      if (from < 0
          || end <= from
          || end > 86500000
          || kind < 0
          || kind > 2
          || target < 0
          || target >= 32
          || actor < 0
          || actor >= 32
          || parent <= 0
          || parent >= 16777215
          || caster <= 0
          || caster >= 16777215
          || serial < 0
          || source < 0
          || length < -1
          || length > 86500000
          || targetMask < 0
          || targetMask > 15
          || sourceMask < 0
          || sourceMask > 15
          || (kind == 0
              ? parent != caster || target != actor || radius < 1200 || radius > 4000
              : parent == caster || radius != 0)) throw invalid(field);
      limits.name(source);
      limits.player(Math.max(actor, target));
      limits.through(15, "medusaGaze duration", end);
      j.beginArray();
      int previous = from, observations = 0;
      while (j.hasNext()) {
        if (kind != 2 || limits.tooManyPoints()) throw invalid(field);
        int time = number(j, field),
            x = number(j, field),
            y = number(j, field),
            mask = number(j, field);
        if (time < previous
            || time >= end
            || x < 0
            || x > 32768
            || y < 0
            || y > 32768
            || mask < 0
            || mask > 15) throw invalid(field);
        previous = time;
        observations++;
      }
      j.endArray();
      if (kind == 2 && observations == 0 || j.hasNext()) throw invalid(field);
      j.endArray();
    }
    j.endArray();
  }
}
