package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayJson.*;

import android.util.JsonReader;
import java.io.IOException;

/** Android streaming import checks for tidehunter. */
final class HeroTidehunterEncoding {

  static void tideAnchors(JsonReader j, ReplayChecks limits) throws IOException {
    final String field = "tideAnchors";
    j.beginArray();
    while (j.hasNext()) {
      if (limits.tooManyFacts()) throw invalid(field);
      j.beginArray();
      int from = number(j, field),
          end = number(j, field),
          cast = number(j, field),
          actor = number(j, field),
          target = number(j, field),
          handle = number(j, field),
          x = number(j, field),
          y = number(j, field),
          normal = number(j, field),
          anchorMask = number(j, field),
          targetMask = number(j, field);
      if (from < 0
          || end <= from
          || end > 86500000
          || cast < -1
          || actor < 0
          || actor >= 32
          || target < 0
          || target >= 32
          || target == actor
          || handle <= 0
          || handle >= 16777215
          || !insideMap(x, y)
          || normal < 0
          || normal > 86500000
          || anchorMask < 0
          || anchorMask > 15
          || targetMask < 0
          || targetMask > 15) throw invalid(field);
      if (cast >= 0) limits.cast(cast);
      limits.player(Math.max(actor, target));
      limits.through(18, "tideAnchors duration", end);
      int previous = from - 1, samples = 0;
      j.beginArray();
      while (j.hasNext()) {
        if (limits.tooManyPoints()) throw invalid(field);
        int t = number(j, field),
            px = number(j, field),
            py = number(j, field),
            mask = number(j, field),
            hp = number(j, field);
        if (t <= previous
            || t >= end
            || (samples == 0 && t != from)
            || !insideMap(px, py)
            || mask < 0
            || mask > 15
            || hp < 1
            || hp > 16) throw invalid(field);
        previous = t;
        samples++;
      }
      j.endArray();
      if (samples == 0 || j.hasNext()) throw invalid(field);
      j.endArray();
    }
    j.endArray();
  }
}
