package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayJson.*;

import android.util.JsonReader;
import java.io.IOException;

/** Android streaming import checks for earth_spirit. */
final class HeroEarthSpiritEncoding {

  static void earthSpiritStates(JsonReader j, ReplayChecks limits) throws IOException {
    final String field = "earthSpiritStates";
    j.beginArray();
    while (j.hasNext()) {
      if (limits.tooManyFacts()) throw invalid(field);
      j.beginArray();
      int from = number(j, field), end = number(j, field), kind = number(j, field);
      int target = number(j, field),
          actor = number(j, field),
          parent = number(j, field),
          serial = number(j, field);
      int nominal = number(j, field),
          mask = number(j, field),
          sourceMask = number(j, field),
          flags = number(j, field);
      boolean stone = kind == 2 && (flags & 4) != 0;
      if (from < 0
          || end <= from
          || end > 86500000
          || kind < 0
          || kind > 3
          || actor < 0
          || actor >= 32
          || parent <= 0
          || parent >= 16777215
          || serial < 0
          || nominal < -1
          || nominal > 86500000
          || mask < 0
          || mask > 15
          || sourceMask < 0
          || sourceMask > 15
          || flags < 0
          || flags > 7) throw invalid(field);
      if (stone) {
        if (target != -1 || flags != 4) throw invalid(field);
      } else {
        if (target < 0 || target >= 32) throw invalid(field);
        boolean ok =
            switch (kind) {
              case 0 -> flags == 0 && target != actor || flags == 2 && target == actor;
              case 1, 3 -> target != actor && (flags == 0 || flags == 1);
              case 2 ->
                  flags == 1 && target == actor || (flags == 0 || flags == 2) && target != actor;
              default -> false;
            };
        if (!ok) throw invalid(field);
      }
      limits.player(Math.max(actor, target));
      limits.through(12, "earthSpirit duration", end);
      j.beginArray();
      int previous = from, observations = 0;
      while (j.hasNext()) {
        if (!stone || limits.tooManyPoints()) throw invalid(field);
        int time = number(j, field),
            x = number(j, field),
            y = number(j, field),
            vis = number(j, field);
        if (time < previous || time >= end || !insideMap(x, y) || vis < 0 || vis > 15)
          throw invalid(field);
        previous = time;
        observations++;
      }
      j.endArray();
      if (stone && observations == 0 || j.hasNext()) throw invalid(field);
      j.endArray();
    }
    j.endArray();
  }

  static void earthSpiritFlows(JsonReader j, ReplayChecks limits) throws IOException {
    final String field = "earthSpiritFlows";
    j.beginArray();
    while (j.hasNext()) {
      if (limits.tooManyFacts()) throw invalid(field);
      j.beginArray();
      int from = number(j, field),
          end = number(j, field),
          cast = number(j, field),
          kind = number(j, field);
      int actor = number(j, field),
          handle = number(j, field),
          prepEnd = number(j, field),
          stoneAt = number(j, field);
      int outcome = number(j, field), mask = number(j, field);
      int x0 = number(j, field),
          y0 = number(j, field),
          x1 = number(j, field),
          y1 = number(j, field);
      if (from < 0
          || end <= from
          || end > 86500000
          || cast < 0
          || kind < 0
          || kind > 2
          || actor < 0
          || actor >= 32
          || handle <= 0
          || handle >= 16777215
          || mask < 0
          || mask > 15) throw invalid(field);
      if (kind == 0) {
        if (prepEnd < from
            || prepEnd > end
            || (stoneAt != -1 && (stoneAt < from || stoneAt > end))
            || outcome < 0
            || outcome > 4
            || !((x0 == 0 && y0 == 0) || insideMap(x0, y0))
            || (stoneAt < 0 ? (x1 != 0 || y1 != 0) : !insideMap(x1, y1))) throw invalid(field);
      } else {
        if (prepEnd != 0
            || stoneAt != 0
            || (outcome != 0 && outcome != 1 && outcome != 4)
            || !insideMap(x0, y0)
            || !insideMap(x1, y1)) throw invalid(field);
      }
      limits.player(actor);
      limits.cast(cast);
      limits.through(12, "earthSpirit duration", end);
      j.beginArray();
      int previous = from - 1, observations = 0;
      while (j.hasNext()) {
        if (limits.tooManyPoints()) throw invalid(field);
        int time = number(j, field),
            x = number(j, field),
            y = number(j, field),
            vis = number(j, field);
        if (time <= previous || time > end || !insideMap(x, y) || vis < 0 || vis > 15)
          throw invalid(field);
        previous = time;
        observations++;
      }
      j.endArray();
      if (observations == 0 || j.hasNext()) throw invalid(field);
      j.endArray();
    }
    j.endArray();
  }
}
