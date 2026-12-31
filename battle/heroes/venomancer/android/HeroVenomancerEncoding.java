package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayJson.*;

import android.util.JsonReader;
import java.io.IOException;

/** Android streaming import checks for venomancer. */
final class HeroVenomancerEncoding {

  static void venomancerStates(JsonReader j, ReplayChecks limits) throws IOException {
    final String field = "venomancerStates";
    j.beginArray();
    while (j.hasNext()) {
      if (limits.tooManyFacts()) throw invalid(field);
      j.beginArray();
      int from = number(j, field), end = number(j, field), kind = number(j, field);
      int target = number(j, field),
          actor = number(j, field),
          parent = number(j, field),
          serial = number(j, field);
      int duration = number(j, field),
          mask = number(j, field),
          sourceMask = number(j, field),
          copy = number(j, field);
      if (from < 0
          || end <= from
          || end > 86500000
          || kind < 0
          || kind > 3
          || target < (copy == 1 && kind < 3 ? -1 : 0)
          || target >= 32
          || actor < 0
          || actor >= 32
          || actor == target
          || parent <= 0
          || parent >= 16777215
          || serial < 0
          || duration < -1
          || duration > 86500000
          || mask < 0
          || mask > 15
          || sourceMask < 0
          || sourceMask > 15
          || copy < 0
          || copy > 1) throw invalid(field);
      limits.player(Math.max(target, actor));
      limits.through(4, "venomancerStates duration", end);
      j.beginArray();
      int previous = from, observations = 0;
      while (j.hasNext()) {
        if (copy != 1 || limits.tooManyPoints()) throw invalid(field);
        int time = number(j, field),
            x = number(j, field),
            y = number(j, field),
            vis = number(j, field);
        if (time < previous
            || time >= end
            || x <= 0
            || x >= 32768
            || y <= 0
            || y >= 32768
            || vis < 0
            || vis > 15) throw invalid(field);
        previous = time;
        observations++;
      }
      j.endArray();
      int ability = number(j, field);
      if (ability <= 0 || ability >= 16777215) throw invalid(field);
      if (copy == 1 && observations == 0 || j.hasNext()) throw invalid(field);
      j.endArray();
    }
    j.endArray();
  }

  static void plagueWards(JsonReader j, ReplayChecks limits) throws IOException {
    final String field = "plagueWards";
    j.beginArray();
    while (j.hasNext()) {
      if (limits.tooManyFacts()) throw invalid(field);
      j.beginArray();
      int from = number(j, field),
          end = number(j, field),
          cast = number(j, field),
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
      if (cast < -1
          || serial < 0
          || serial >= 16777215
          || !insideMap(x, y)
          || cast < 0 && serial != 0) throw invalid(field);
      limits.through(5, "plagueWards duration", end);
      limits.cast(cast);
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
