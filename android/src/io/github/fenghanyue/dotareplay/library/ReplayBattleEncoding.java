package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayJson.*;

import android.util.JsonReader;
import android.util.JsonToken;
import java.io.IOException;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;

/** Read the common v1 tables and route optional tables directly to their registered source. */
final class ReplayBattleEncoding {

  private final ReplayChecks limits;
  private final ReplayMapPickups pickups = new ReplayMapPickups();
  private int names, casts, pathCount = -1, lifeCount = -1;

  ReplayBattleEncoding(ReplayChecks limits) {
    this.limits = limits;
  }

  void check(int players) throws IOException {
    if (pathCount < 0) return;
    if (lifeCount != players || pathCount != players) throw invalid("battle references");
    limits.checkReferences(players, names, casts);
  }

  private void track(JsonReader j, int stride, String field) throws IOException {
    int i = 0;
    long t = 0, x = 0, y = 0;
    j.beginArray();
    while (j.hasNext()) {
      int value = number(j, field);
      int column = i++ % stride;
      if (column == 0) {
        if (limits.tooManyPoints()) throw invalid("battle track size");
        if (stride == 3) t += value < 0 ? -1L - value : value;
        else {
          if (value < t) throw invalid(field);
          t = value;
        }
        if (t > 86500000) throw invalid(field);
      } else if (stride == 2) {
        if (value != 0 && value != 1) throw invalid(field);
      } else if (column == 1 || column == 2) {
        if (column == 1) x = stride == 3 ? x + value : value;
        else y = stride == 3 ? y + value : value;
        if (x < 0 || y < 0 || x > 32768 || y > 32768) throw invalid(field);
      } else if (field.equals("channels") && (value < 0 || value > 15)) throw invalid(field);
    }
    if (i % stride != 0) throw invalid(field);
    j.endArray();
  }

  private void rows(JsonReader j, String field, int min, int max) throws IOException {
    j.beginArray();
    int n = 0;
    boolean flight = field.equals("flights"),
        hit = field.equals("hits"),
        innate = field.equals("innates");
    boolean connection = field.equals("connections");
    boolean child =
        field.equals("regions") || field.equals("moves") || field.equals("channels") || connection;
    while (j.hasNext()) {
      if (limits.tooManyFacts() || j.peek() != JsonToken.BEGIN_ARRAY) throw invalid(field);
      j.beginArray();
      int col = 0, kind = -1, name = -1, start = -1, casterSerial = -1;
      while (j.hasNext()) {
        if (col >= max) throw invalid(field);
        if (field.equals("regions") && (col == 11 || col == 12)) track(j, 4, field);
        else if (field.equals("flights") && col == 13 && kind != 2) track(j, 3, field);
        else if (field.equals("channels") && col == 10 && j.peek() == JsonToken.BEGIN_ARRAY) {
          track(j, 4, field);
          if (j.hasNext()) throw invalid(field);
        } else {
          double value = decimal(j, field);
          if ((col == 0 || col == 1 && (child || flight))
              && (value < 0 || value > 86500000 || value != (int) value)) throw invalid(field);
          if (innate) {
            if (value != (int) value
                || col == 1 && (value <= start || value > 86500000)
                || col >= 2 && col <= 7 && value < 0
                || (col == 3 || col == 4) && (value == 0 || value >= 16777215))
              throw invalid(field);
            if (col == 0) start = (int) value;
            if (col == 2) limits.player((int) value);
            if (col == 5 || col == 6) limits.name((int) value);
          }
          if (connection) {
            if (value != (int) value
                || (col == 4 ? value < -1 : value < 0)
                || col == 1 && value <= start
                || col == 3 && (value == 0 || value >= 16777215)
                || col == 6 && casterSerial == 0 && value == 0
                || col == 7 && value > 500000
                || col == 9 && value > 1) throw invalid(field);
            if (col == 0) start = (int) value;
            if (col == 4) limits.player((int) value);
            if (col == 5) casterSerial = (int) value;
          }
          if (field.equals("actions")
              && (value != (int) value
                  || col == 2 && (value < 0 || value >= 10)
                  || col == 5 && (value < 0 || value > 3)
                  || col == 6 && (value < -1 || value >= 10))) throw invalid(field);

          if (col == 26 && field.equals("regions")) pickups.binding(name, value);
          if (flight && col == 5) {
            kind = (int) value;
            if (kind != value || kind != 0 && name < 0) throw invalid(field);
          }
          if (col == 2 && child || flight && col == 6 || hit && col == 13) {
            if (value != (int) value || value < (child ? 0 : -1)) throw invalid(field);
            limits.cast((int) value);
          }
          if (col == 1 && (field.equals("casts") || field.equals("actions") || hit)
              || col == 2 && (flight || field.equals("links"))
              || col == 25 && field.equals("regions")) {
            if (value != (int) value || value < (flight ? -1 : 0)) throw invalid(field);
            name = (int) value;
            limits.name(name);
          }
        }
        col++;
      }
      j.endArray();
      if (col < min || field.equals("flights") && (kind < 0 || kind > 2 || kind == 2 && col < 18))
        throw invalid(field);
      n++;
    }
    j.endArray();
    if (field.equals("casts")) casts = n;
  }

  // Packet positions are absolute observations. The low four bits of
  // a replica point are the same vision mask as a hero frame.
  private void battleUnits(JsonReader j, String field) throws IOException {
    boolean phase = field.equals("phases");
    int[] r = new int[phase ? 13 : 10];
    j.beginArray();
    while (j.hasNext()) {
      if (limits.tooManyFacts()) throw invalid(field);
      j.beginArray();
      for (int i = 0; i < r.length; i++) r[i] = number(j, field);
      int handle = r[phase ? 4 : 5];
      if (r[0] < 0
          || r[1] <= r[0]
          || r[1] > 86500000
          || r[2] < 0
          || r[2] >= 32
          || handle <= 0
          || handle >= 16777215) throw invalid(field);
      limits.player(r[2]);
      limits.through(6, "battle unit duration", r[1]);
      if (phase) {
        if (r[3] < 0 || r[5] < -1 || r[5] >= 32 || r[10] < 0 || r[10] > 15) throw invalid(field);
        for (int i = 6; i <= 9; i++) if (r[i] < 0 || r[i] > 32768) throw invalid(field);
        limits.name(r[3]);
        limits.player(r[5]);
      } else {
        if (r[3] < 0 || r[3] >= 32 || r[6] <= 0 || r[7] < -1) throw invalid(field);
        limits.player(r[3]);
        limits.name(r[7]);
        j.beginArray();
        int last = -1;
        while (j.hasNext()) {
          int t = number(j, field),
              x = number(j, field),
              y = number(j, field),
              state = number(j, field);
          if (limits.tooManyPoints()
              || last < 0 && t != r[0]
              || t <= last
              || t >= r[1]
              || !insideMap(x, y)
              || state < 0
              || state > 3231) throw invalid(field);
          last = t;
        }
        if (last < 0) throw invalid(field);
        j.endArray();
      }
      if (j.hasNext()) throw invalid(field);
      j.endArray();
    }
    j.endArray();
  }

  void battle(JsonReader j) throws IOException {
    Set<String> seen = new HashSet<>();
    j.beginObject();
    while (j.hasNext()) {
      String field = j.nextName();
      if (!seen.add(field)) throw invalid("duplicate battle field");
      switch (field) {
        case "version":
          if (number(j, field) != 1) throw invalid("battle version");
          break;
        case "names":
          j.beginArray();
          while (j.hasNext()) {
            if (++names > 16384 || j.peek() != JsonToken.STRING) throw invalid(field);
            String key = j.nextString();
            if (!key.matches("[a-z0-9_]{1,96}")) throw invalid(field);
            pickups.name(key, names - 1);
          }
          j.endArray();
          break;
        case "paths":
        case "life":
          int count = 0;
          j.beginArray();
          while (j.hasNext()) {
            if (++count > 32) throw invalid(field);
            track(j, field.equals("life") ? 2 : 3, field);
          }
          j.endArray();
          if (field.equals("life")) lifeCount = count;
          else pathCount = count;
          break;
        case "casts":
          rows(j, field, 16, 25);
          break;
        case "actions":
        case "innates":
          rows(j, field, 9, 9);
          break;
        case "regions":
          rows(j, field, 16, 27);
          break;
        case "flights":
          rows(j, field, 17, 22);
          break;
        case "channels":
          rows(j, field, 7, 12);
          break;
        case "moves":
          rows(j, field, 9, 12);
          break;
        case "connections":
          rows(j, field, 10, 10);
          break;
        case "replicas":
        case "phases":
          battleUnits(j, field);
          break;
        case "links":
          rows(j, field, 9, 14);
          break;
        case "hits":
          rows(j, field, 8, 14);
          break;
        case "globals":
          rows(j, field, 6, 8);
          break;
        case "diagnostics":
          inspectValue(j, 2);
          break;

        default:
          ReplayExtras.read(field, j, limits);
      }
    }
    j.endObject();
    pickups.check();
    if (!seen.containsAll(
        Arrays.asList(
            "version",
            "names",
            "paths",
            "life",
            "casts",
            "regions",
            "flights",
            "channels",
            "moves",
            "links",
            "hits",
            "globals"))) throw invalid("incomplete battle");
  }
}
