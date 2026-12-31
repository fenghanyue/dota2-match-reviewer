package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayJson.*;
import static io.github.fenghanyue.dotareplay.ReplayPeople.*;
import static io.github.fenghanyue.dotareplay.ReplayUpgradesEncoding.*;

import android.util.JsonReader;
import android.util.JsonToken;
import java.io.BufferedReader;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.HashSet;
import java.util.Set;

/** Stream and validate the complete file before it can enter the library. */
final class ReplayFileValidator {
  static void validate(File file) throws IOException {
    Set<String> required = new HashSet<>();
    ReplayEncoding encoding = new ReplayEncoding();
    int players = 0;
    double duration = 0;
    try (JsonReader j =
        new JsonReader(
            new BufferedReader(
                new InputStreamReader(new FileInputStream(file), StandardCharsets.UTF_8)))) {
      j.setLenient(false);
      j.beginObject();
      while (j.hasNext()) {
        String key = j.nextName();
        if (!safeToken(key) || !required.add(key))
          throw new IOException("invalid or duplicate field");
        switch (key) {
          case "schema":
            if (j.peek() != JsonToken.NUMBER || j.nextInt() != 1)
              throw new IOException("schema mismatch");
            break;
          case "id":
            if (j.peek() != JsonToken.STRING || !ReplaySource.validId(j.nextString()))
              throw new IOException("invalid id");
            break;
          case "duration":
            if (j.peek() != JsonToken.NUMBER) throw new IOException("invalid duration");
            duration = j.nextDouble();
            if (!(duration > 0 && duration <= 24 * 60 * 60))
              throw new IOException("invalid duration");
            break;
          case "heroNames":
            j.beginArray();
            int n = 0;
            while (j.hasNext()) {
              if (++n > 32
                  || j.peek() != JsonToken.STRING
                  || !j.nextString().matches("[a-zA-Z_0-9-]{1,96}"))
                throw new IOException("invalid hero");
            }
            j.endArray();
            if (n < 1) throw new IOException("missing hero");
            players = n;
            break;
          case "steamIds":
            accounts(j);
            break;
          case "playerNames":
            playerNames(j, null);
            break;
          case "aghanimUpgrades":
            aghanimUpgrades(j);
            break;
          case "aghChanges":
            changes(j, true);
            break;
          case "ultChanges":
            changes(j, false);
            break;
          case "teamTags":
            tags(j);
            break;
          case "leagueId":
            league(j);
            break;
          case "kda":
            if (j.peek() == JsonToken.NULL) j.nextNull();
            else stats(j, false);
            break;
          case "frameDeltas":
            if (number(j, key) != 1) throw new IOException("unsupported frame encoding");
            break;
          case "battle":
            encoding.battle(j);
            break;
          case "creeps":
            encoding.creeps(j);
            break;
          case "frames":
            encoding.frames(j);
            break;
          case "purchases":
          case "extraDamage":
          case "permanentBuffs":
          case "objectives":
          case "skillUpgrades":
          case "support":
          case "killsByOpponent":
          case "summary":
          case "events":
          case "scores":
          case "teams":
            if (j.peek() != JsonToken.BEGIN_ARRAY) throw new IOException("invalid array");
            inspectValue(j, 1);
            break;
          default:
            inspectValue(j, 1);
        }
      }
      j.endObject();
      encoding.check(required.contains("frameDeltas"), players, duration);
      if (j.peek() != JsonToken.END_DOCUMENT
          || !required.contains("id")
          || !required.contains("schema")
          || !required.contains("duration")
          || !required.contains("heroNames")
          || !required.contains("teams")
          || !required.contains("frames")
          || !required.contains("events")
          || !required.contains("scores")
          || !required.contains("summary")) throw new IOException("invalid replay schema");
    } catch (IllegalStateException | NumberFormatException err) {
      throw new IOException("invalid replay encoding", err);
    }
  }
}
