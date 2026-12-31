package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayCard.*;
import static io.github.fenghanyue.dotareplay.ReplayFeatures.*;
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
import java.util.ArrayList;
import org.json.JSONArray;
import org.json.JSONObject;

/** Extract a compact card and downgrade guards from a validated replay. */
final class ReplayIndexReader {
  static <T extends ReplayCard> T prepare(T entry, File data, int revision) throws IOException {
    JSONArray ids = null, summary = new JSONArray(), kda = null;
    ArrayList<String[]> upgrades = null;
    ReplayUpgradesEncoding.Tracks aghTracks = null, ultTracks = null;
    int nameCount = -1;
    try (JsonReader j =
        new JsonReader(
            new BufferedReader(
                new InputStreamReader(new FileInputStream(data), StandardCharsets.UTF_8), 65536))) {
      j.beginObject();
      while (j.hasNext()) {
        String key = j.nextName();
        switch (key) {
          case "id":
            entry.id = j.nextString();
            put(entry.card, key, entry.id);
            break;
          case "duration":
            {
              double v = j.nextDouble();
              if (!(v > 0 && v <= 86400)) throw new IOException("invalid duration");
              put(entry.card, key, v);
              break;
            }
          case "heroNames":
            put(entry.card, key, list(j, true));
            break;
          case "steamIds":
            ids = accounts(j);
            break;
          case "playerNames":
            nameCount = playerNames(j, entry.capabilities);
            break;
          case "permanentBuffs":
            permanentCapabilities(j, entry.capabilities);
            break;
          case "aghChanges":
            aghTracks = changes(j, true);
            break;
          case "ultChanges":
            ultTracks = changes(j, false);
            break;
          case "aghanimUpgrades":
            upgrades = aghanimUpgrades(j);
            break;
          case "objectives":
            objectiveCapabilities(j, entry.capabilities);
            break;
          case "summary":
            summary = stats(j, true);
            break;
          case "kda":
            if (j.peek() == JsonToken.NULL) j.nextNull();
            else kda = stats(j, false);
            break;
          case "teamTags":
            put(entry.card, key, tags(j));
            break;
          case "leagueId":
            put(entry.card, key, league(j));
            break;
          case "teams":
          case "scores":
            put(entry.card, key, list(j, false));
            break;
          case "winner":
            if (j.peek() == JsonToken.NUMBER) put(entry.card, key, j.nextInt());
            else j.skipValue();
            break;
          case "mapBuild":
            if (j.peek() == JsonToken.STRING) {
              String build = j.nextString();
              if (build.matches("dota_v705[3-7]")) entry.capabilities.add("map:" + build);
            } else j.skipValue();
            break;
          case "battle":
            // validate() has checked the complete v1 stream before publication.
            j.beginObject();
            while (j.hasNext()) {
              String layer = j.nextName();

              String feature = ReplayExtras.feature(layer);
              if (feature != null) entry.capabilities.add(feature);
              j.skipValue();
            }
            j.endObject();
            entry.capabilities.add("battle:1");
            break;
          case "creeps":
            j.skipValue();
            entry.capabilities.add("creeps:1");
            break;
          case "frames":
            frameCapabilities(j, entry.capabilities);
            break;
          default:
            if (j.peek() == JsonToken.BEGIN_ARRAY
                && (key.endsWith("Events")
                    || key.equals("wards")
                    || key.equals("fountains")
                    || key.equals("purchases")
                    || key.equals("extraDamage")
                    || key.equals("skillUpgrades")
                    || key.equals("support")
                    || key.equals("killsByOpponent"))) {
              j.beginArray();
              if (j.hasNext()) entry.capabilities.add(key);
              while (j.hasNext()) j.skipValue();
              j.endArray();
            } else j.skipValue();
        }
      }
      j.endObject();
    }
    if (!ReplaySource.validId(entry.id)
        || !entry.card.has("duration")
        || !entry.card.has("heroNames")
        || !entry.card.has("teams")
        || !entry.card.has("scores")) throw new IOException("missing replay summary");
    if (!entry.card.has("winner")) put(entry.card, "winner", JSONObject.NULL);
    if (nameCount >= 0 && nameCount != entry.card.optJSONArray("heroNames").length())
      throw new IOException("player name count mismatch");
    indexPlayers(entry, ids, summary, kda);
    if (upgrades != null) indexUpgrades(entry, upgrades);
    indexChanges(entry, "aghChanges", aghTracks);
    indexChanges(entry, "ultChanges", ultTracks);
    entry.nativeRevision = revision;
    return entry;
  }
}
