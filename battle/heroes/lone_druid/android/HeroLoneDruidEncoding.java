package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayJson.*;

import android.util.JsonReader;
import java.io.IOException;

/** Android streaming import checks for lone_druid. */
final class HeroLoneDruidEncoding {

  // A dead Spirit Bear can return with the same handle. Validate
  // independent, disjoint lifetimes for each controlling hero.
  static void spiritBears(JsonReader j, ReplayChecks limits) throws IOException {
    String field = "spiritBears";
    int[] ends = new int[32];
    j.beginArray();
    while (j.hasNext()) {
      if (limits.tooManyFacts()) throw invalid(field);
      j.beginArray();
      int from = number(j, field),
          end = number(j, field),
          slot = number(j, field),
          handle = number(j, field);
      if (slot < 0
          || slot >= ends.length
          || from < ends[slot]
          || end <= from
          || end > 86500000
          || handle <= 0
          || handle >= 16777215) throw invalid(field);
      limits.player(slot);
      limits.through(8, "spiritBears duration", end);
      ends[slot] = end;
      // The position stream may reuse a summon region. HP is required.
      for (int part = 0; part < 2; part++) {
        j.beginArray();
        int previous = -1;
        while (j.hasNext()) {
          if (limits.tooManyPoints()) throw invalid(field);
          int time = number(j, field);
          if (time <= previous || time >= end || previous < 0 && time != from) throw invalid(field);
          previous = time;
          if (part == 0) {
            int x = number(j, field), y = number(j, field), mask = number(j, field);
            if (x <= 0 || x >= 32768 || y <= 0 || y >= 32768 || mask < 0 || mask > 15)
              throw invalid(field);
          } else {
            int hp = number(j, field);
            if (hp <= 0 || hp > 100) throw invalid(field);
          }
        }
        if (part == 1 && previous < 0) throw invalid(field);
        j.endArray();
      }
      if (j.hasNext()) throw invalid(field);
      j.endArray();
    }
    j.endArray();
  }
}
