package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayJson.*;

import android.util.JsonReader;
import java.io.IOException;

/** Android streaming import checks for brewmaster. */
final class HeroBrewmasterEncoding {

  static void brewSpirits(JsonReader j, ReplayChecks limits) throws IOException {
    brewUnits(j, "brewSpirits", limits);
  }

  static void brewPulls(JsonReader j, ReplayChecks limits) throws IOException {
    brewUnits(j, "brewPulls", limits);
  }

  private static void brewUnits(JsonReader j, String field, ReplayChecks limits)
      throws IOException {
    final boolean pull = field.equals("brewPulls");
    j.beginArray();
    while (j.hasNext()) {
      if (limits.tooManyFacts()) throw invalid(field);
      j.beginArray();
      int from = number(j, field), end = number(j, field), cast = number(j, field);
      if (from < 0 || end <= from || end > 86500000 || cast < 0) throw invalid(field);
      limits.through(1, "brewSpirits or brewPulls duration", end);
      limits.cast(cast);
      if (pull) {
        int fire = number(j, field), target = number(j, field), ally = number(j, field);
        if (fire <= 0 || target <= 0 || fire == target || ally < 0 || ally > 1)
          throw invalid(field);
        for (int point = 0; point < 2; point++) {
          int x = number(j, field), y = number(j, field);
          if (x < 0 || x >= 32768 || y < 0 || y >= 32768 || (x == 0) != (y == 0))
            throw invalid(field);
        }
        int mask = number(j, field);
        if (mask < 0 || mask > 15) throw invalid(field);
        pairedTrack(j, limits, field, from, end);
      } else {
        int handle = number(j, field), reason = number(j, field);
        if (handle <= 0 || handle >= 16777215 || reason < 0 || reason > 3) throw invalid(field);
        int previous = -1;
        j.beginArray();
        while (j.hasNext()) {
          if (limits.tooManyPoints()) throw invalid(field);
          int time = number(j, field), hp = number(j, field);
          if (time <= previous
              || time >= end
              || previous < 0 && time != from
              || hp <= 0
              || hp > 100) throw invalid(field);
          previous = time;
        }
        j.endArray();
        if (previous < 0 || j.hasNext()) throw invalid(field);
      }
      j.endArray();
    }
    j.endArray();
  }

  static void brewStates(JsonReader j, ReplayChecks limits) throws IOException {
    final String field = "brewStates";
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
          || kind > 2
          || target < 0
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
      limits.through(10, "brewStates duration", end);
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
      if (copy == 1 && observations == 0 || j.hasNext()) throw invalid(field);
      j.endArray();
    }
    j.endArray();
  }

  // Both endpoints are sampled together, with independent vision masks.
  private static void pairedTrack(
      JsonReader j, ReplayChecks limits, String field, int from, int end) throws IOException {
    j.beginArray();
    int previous = from, observations = 0;
    while (j.hasNext()) {
      if (limits.tooManyPoints()) throw invalid(field);
      int time = number(j, field);
      if (time < previous || time >= end || observations == 0 && time != from) throw invalid(field);
      for (int i = 0; i < 2; i++) {
        int x = number(j, field), y = number(j, field), mask = number(j, field);
        if (x <= 0 || x >= 32768 || y <= 0 || y >= 32768 || mask < 0 || mask > 15)
          throw invalid(field);
      }
      observations++;
      previous = time;
    }
    j.endArray();
    if (observations == 0 || j.hasNext()) throw invalid(field);
  }
}
