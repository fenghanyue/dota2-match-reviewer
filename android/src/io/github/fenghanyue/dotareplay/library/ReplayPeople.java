package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayCard.*;
import static io.github.fenghanyue.dotareplay.ReplayJson.*;

import android.util.JsonReader;
import android.util.JsonToken;
import java.io.IOException;
import java.util.HashSet;
import java.util.Set;
import java.util.regex.Pattern;
import org.json.JSONArray;
import org.json.JSONObject;

/** Validate identity, player metadata and scoreboard summaries without retaining player names. */
final class ReplayPeople {
  static JSONArray list(JsonReader j, boolean strings) throws IOException {
    JSONArray list = new JSONArray();
    j.beginArray();
    while (j.hasNext()) {
      if (list.length() >= 40) throw new IOException("too many match summary entries");
      if (j.peek() == JsonToken.NULL) {
        j.nextNull();
        list.put(JSONObject.NULL);
      } else if (strings) list.put(j.nextString());
      else list.put(j.nextInt());
    }
    j.endArray();
    return list;
  }

  private static JSONArray nulls(int count) {
    JSONArray rows = new JSONArray();
    while (rows.length() < count) rows.put(JSONObject.NULL);
    return rows;
  }

  // Display names belong to the replay, not the preferences index. Preserve
  // Unicode and punctuation, but refuse control characters and bidi overrides.
  private static final Pattern NAME_CONTROLS =
      Pattern.compile(
          "[\\p{Cc}\\p{Zl}\\p{Zp}\\u061c\\u200b\\u200e\\u200f\\u202a-\\u202e\\u2066-\\u206f\\ufeff]");

  static int playerNames(JsonReader j, Set<String> capabilities) throws IOException {
    int count = 0;
    j.beginArray();
    while (j.hasNext()) {
      if (count >= 32) throw new IOException("too many players");
      if (j.peek() == JsonToken.NULL) j.nextNull();
      else {
        if (j.peek() != JsonToken.STRING) throw new IOException("invalid player name");
        String text = j.nextString();
        if (text.length() > 128 || text.trim().isEmpty() || NAME_CONTROLS.matcher(text).find())
          throw new IOException("invalid player name");
        if (capabilities != null) capabilities.add("name:" + count);
      }
      count++;
    }
    j.endArray();
    return count;
  }

  static JSONArray tags(JsonReader j) throws IOException {
    if (j.peek() == JsonToken.NULL) {
      j.nextNull();
      return nulls(2);
    }
    JSONArray tags = new JSONArray();
    j.beginArray();
    while (j.hasNext()) {
      if (tags.length() >= 2) throw new IOException("too many team tags");
      if (j.peek() == JsonToken.NULL) {
        j.nextNull();
        tags.put(JSONObject.NULL);
        continue;
      }
      if (j.peek() != JsonToken.STRING) throw new IOException("invalid team tag");
      String tag = j.nextString();
      if (!tag.matches("[\\p{L}\\p{M}\\p{N} ._+()!#@/·:\\-]{1,32}") || !tag.equals(tag.trim()))
        throw new IOException("invalid team tag");
      tags.put(tag);
    }
    j.endArray();
    if (tags.length() != 2) throw new IOException("invalid team tags");
    return tags;
  }

  static JSONArray accounts(JsonReader j) throws IOException {
    if (j.peek() == JsonToken.NULL) {
      j.nextNull();
      return null;
    }
    JSONArray ids = new JSONArray();
    Set<String> seen = new HashSet<>();
    j.beginArray();
    while (j.hasNext()) {
      if (ids.length() >= 32) throw new IOException("too many accounts");
      if (j.peek() == JsonToken.NULL) {
        j.nextNull();
        ids.put(JSONObject.NULL);
        continue;
      }
      if (j.peek() != JsonToken.STRING) throw new IOException("account must be a string");
      String value = j.nextString();
      if (!value.matches("[0-9]{17}") || !seen.add(value))
        throw new IOException("invalid or duplicate account");
      long id = Long.parseLong(value) - 76561197960265728L;
      if (id <= 0 || id >= 0xffffffffL) throw new IOException("invalid account");
      ids.put(value);
    }
    j.endArray();
    return ids;
  }

  static Object league(JsonReader j) throws IOException {
    if (j.peek() == JsonToken.NULL) {
      j.nextNull();
      return JSONObject.NULL;
    }
    if (j.peek() != JsonToken.NUMBER) throw new IOException("invalid league");
    int value = j.nextInt();
    if (value < 0) throw new IOException("invalid league");
    return value == 0 ? JSONObject.NULL : value;
  }

  // Derive each triple from the same final player stats used by the report.
  // Legacy exports can have empty/partial summaries or unavailable counters.
  static JSONArray stats(JsonReader j, boolean summary) throws IOException {
    JSONArray rows = new JSONArray();
    j.beginArray();
    while (j.hasNext()) {
      if (rows.length() >= 32) throw new IOException("too many player rows");
      if (j.peek() == JsonToken.NULL) {
        j.nextNull();
        rows.put(JSONObject.NULL);
        continue;
      }
      j.beginArray();
      if (summary && j.hasNext()) j.skipValue(); // level
      JSONArray triple = new JSONArray();
      int columns = 0;
      while (j.hasNext()) {
        if (++columns > 3 || j.peek() != JsonToken.NUMBER) {
          j.skipValue();
          continue;
        }
        double value = j.nextDouble();
        if (value >= 0 && value == (int) value) triple.put((int) value);
      }
      j.endArray();
      if (!summary && (columns != 3 || triple.length() != 3)) throw new IOException("invalid KDA");
      rows.put(triple.length() == 3 ? triple : JSONObject.NULL);
    }
    j.endArray();
    return rows;
  }

  static void indexPlayers(ReplayCard e, JSONArray accounts, JSONArray summary, JSONArray explicit)
      throws IOException {
    JSONArray heroes = e.card.optJSONArray("heroNames"), teams = e.card.optJSONArray("teams");
    int size = heroes.length();
    if (accounts == null) accounts = nulls(size);
    if (accounts.length() != size || summary.length() > size)
      throw new IOException("player count mismatch");
    while (summary.length() < size) summary.put(JSONObject.NULL);
    if (explicit != null && !summary.toString().equals(explicit.toString()))
      throw new IOException("inconsistent KDA");
    put(e.card, "steamIds", accounts);
    put(e.card, "kda", summary);
    if (!e.card.has("teamTags")) put(e.card, "teamTags", nulls(2));
    if (!e.card.has("leagueId")) put(e.card, "leagueId", JSONObject.NULL);
    for (int i = 0; i < size; i++) {
      if (!summary.isNull(i)) e.capabilities.add("kda:" + i);
      if (accounts.isNull(i)) continue;
      int side = teams.optInt(i, 0);
      if (side != 2 && side != 3) throw new IOException("account missing team");
      for (int k = 0; k < size; k++)
        if (k != i && teams.optInt(k, 0) == side && heroes.optString(i).equals(heroes.optString(k)))
          throw new IOException("ambiguous account");
      e.capabilities.add("account:" + i);
    }
    for (int i = 0; i < 2; i++)
      if (!e.card.optJSONArray("teamTags").isNull(i)) e.capabilities.add("teamTag:" + i);
    if (!e.card.isNull("leagueId")) e.capabilities.add("leagueId");
  }
}
