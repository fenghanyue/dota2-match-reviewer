package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayJson.*;

import android.util.JsonReader;
import java.io.IOException;

/** Android streaming import checks for wisp. */
final class HeroWispEncoding {

  static void ioTethers(JsonReader j, ReplayChecks limits) throws IOException {
    final String field = "ioTethers";
    j.beginArray();
    while (j.hasNext()) {
      if (limits.tooManyFacts()) throw invalid(field);
      j.beginArray();
      int start = number(j, field),
          end = number(j, field),
          cast = number(j, field),
          target = number(j, field),
          kind = number(j, field);
      if (start < 0
          || end <= start
          || end > 86500000
          || cast < 0
          || target <= 0
          || target >= 16777215
          || kind < 0
          || kind > 2) throw invalid(field);
      limits.cast(cast);
      limits.through(19, "ioTethers duration", end);
      j.beginArray();
      for (int after = start; j.hasNext(); ) {
        if (limits.tooManyFacts()) throw invalid(field);
        int a = number(j, field), b = number(j, field);
        if (a < after || b <= a || b > end) throw invalid(field);
        after = b;
      }
      j.endArray();
      j.beginArray();
      for (int previous = start; j.hasNext(); ) {
        if (limits.tooManyPoints()) throw invalid(field);
        int t = number(j, field),
            x = number(j, field),
            y = number(j, field),
            mask = number(j, field);
        if (t < previous
            || t >= end
            || x <= 0
            || x >= 32768
            || y <= 0
            || y >= 32768
            || mask < 0
            || mask > 15) throw invalid(field);
        previous = t;
      }
      j.endArray();
      j.endArray();
    }
    j.endArray();
  }

  static void ioSpirits(JsonReader j, ReplayChecks limits) throws IOException {
    final String field = "ioSpirits";
    j.beginArray();
    int intervals = 0, samples = 0;
    while (j.hasNext()) {
      if (limits.tooManyFacts() || ++intervals > 10000) throw invalid(field);
      j.beginArray();
      int from = number(j, field),
          end = number(j, field),
          actor = number(j, field),
          owner = number(j, field),
          form = number(j, field);
      if (from < 0
          || end <= from
          || end > 86500000
          || actor < 0
          || actor >= 32
          || owner <= 0
          || owner >= 16777215
          || form < 0
          || form > 1) throw invalid(field);
      limits.through(20, "ioSpirits duration", end);
      limits.player(actor);
      j.beginArray();
      int prev = from - 1;
      while (j.hasNext()) {
        if (limits.tooManyPoints() || ++samples > 400000) throw invalid(field);
        int t = number(j, field), radius = number(j, field), enemy = number(j, field);
        if (t <= prev
            || t >= end
            || prev == from - 1 && t != from
            || radius < 150
            || radius > 750
            || enemy != 0 && (enemy < 150 || enemy > 750)) throw invalid(field);
        prev = t;
      }
      j.endArray();
      if (prev < from || j.hasNext()) throw invalid(field);
      j.endArray();
    }
    j.endArray();
  }

  static void relocates(JsonReader j, ReplayChecks limits) throws IOException {
    final String field = "relocates";
    j.beginArray();
    while (j.hasNext()) {
      if (limits.tooManyFacts()) throw invalid(field);
      j.beginArray();
      int from = number(j, field),
          end = number(j, field),
          cast = number(j, field),
          phase = number(j, field);
      int actor = number(j, field), target = number(j, field);
      int ox = number(j, field),
          oy = number(j, field),
          dx = number(j, field),
          dy = number(j, field);
      int actorMask = number(j, field),
          targetMask = number(j, field),
          nominal = number(j, field),
          tick = number(j, field);
      int px = number(j, field),
          py = number(j, field),
          qx = number(j, field),
          qy = number(j, field);
      boolean live = phase == 0 || phase == 2;
      if (from < 0
          || end <= from
          || end > 86500000
          || cast < 0
          || phase < 0
          || phase > 3
          || actor < 0
          || actor >= 32
          || target < -1
          || target >= 32
          || target == actor
          || !insideMap(ox, oy)
          || !insideMap(dx, dy) && (phase != 0 || dx != 0 || dy != 0)
          || actorMask < 0
          || actorMask > 15
          || targetMask < 0
          || targetMask > 15
          || tick < 0
          || tick > 500000
          || (live
              ? target != -1 || nominal <= 0 || nominal > 12000
              : end != from + 1 || nominal != 0)
          || (target < 0
              ? targetMask != 0 || px != 0 || py != 0 || qx != 0 || qy != 0
              : !insideMap(px, py) || !insideMap(qx, qy))
          || j.hasNext()) throw invalid(field);
      j.endArray();
      limits.player(Math.max(actor, target));
      limits.cast(cast);
      limits.through(21, "relocates duration", end);
    }
    j.endArray();
  }
}
