package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayJson.*;

import android.util.JsonReader;
import android.util.JsonToken;
import java.io.IOException;
import java.util.ArrayList;
import org.json.JSONArray;

/** Validate sparse and final upgrades, including observations preceding the player list. */
final class ReplayUpgradesEncoding {
  private static String upgradeState(JsonReader j) throws IOException {
    if (j.peek() == JsonToken.NULL) {
      j.nextNull();
      return null;
    }
    if (j.peek() != JsonToken.STRING) throw new IOException("invalid upgrade state");
    String state = j.nextString();
    switch (state) {
      case "none":
      case "active":
        return state;
      default:
        if (ReplayExtras.upgrade(state) != null) return state;
        throw new IOException("unknown upgrade state");
    }
  }

  static final class Tracks {
    final int[] flags = new int[32];
    final ReplayUpgradeDetail[] details = new ReplayUpgradeDetail[32];
    int count;
  }

  // Stream sparse change records. Only retain which heroes have usable
  // observations, since heroNames can occur after the tracks in the JSON.
  static Tracks changes(JsonReader j, boolean agh) throws IOException {
    if (j.peek() != JsonToken.BEGIN_ARRAY) throw new IOException("expected hero tracks");
    Tracks tracks = new Tracks();
    int[] flags = tracks.flags;
    int slot = 0;
    j.beginArray();
    while (j.hasNext()) {
      if (slot >= flags.length || j.peek() != JsonToken.BEGIN_ARRAY)
        throw new IOException("invalid hero track");
      j.beginArray();
      int last = -1;
      while (j.hasNext()) {
        if (j.peek() != JsonToken.BEGIN_ARRAY) throw new IOException("expected change record");
        j.beginArray();
        if (j.peek() != JsonToken.NUMBER) throw new IOException("expected change tick");
        int tick = j.nextInt();
        if (tick <= last) throw new IOException("unordered change ticks");
        last = tick;
        if (agh) {
          for (int item = 0; item < 2; item++) {
            String value = upgradeState(j);
            if (value == null) continue;
            flags[slot] |= 1 << item;
            if (!value.equals("active") && !value.equals("none")) {
              ReplayUpgradeDetail detail = ReplayExtras.upgrade(value);
              if (tracks.details[slot] != null && tracks.details[slot] != detail)
                throw new IOException("conflicting upgrade sources");
              tracks.details[slot] = detail;
              flags[slot] |= 4 << item;
            }
          }
        } else if (j.peek() == JsonToken.NULL) j.nextNull();
        else {
          if (j.peek() != JsonToken.STRING) throw new IOException("invalid ultimate state");
          switch (j.nextString()) {
            case "ready":
            case "mana":
            case "cooldown":
            case "unlearned":
              flags[slot] = 1;
              break;
            default:
              throw new IOException("unknown ultimate state");
          }
        }
        if (j.hasNext()) throw new IOException("too many fields in change record");
        j.endArray();
      }
      j.endArray();
      slot++;
    }
    j.endArray();
    tracks.count = slot;
    return tracks;
  }

  static void indexChanges(ReplayCard entry, String key, Tracks tracks) throws IOException {
    if (tracks == null) return;
    int[] flags = tracks.flags;
    JSONArray heroes = entry.card.optJSONArray("heroNames");
    if (tracks.count != heroes.length()) throw new IOException("hero track count mismatch");
    for (int slot = 0; slot < tracks.count; slot++) {
      if (tracks.details[slot] != null)
        tracks.details[slot].capability(heroes.optString(slot), true);
      for (int bit = 1; bit <= 8; bit <<= 1)
        if ((flags[slot] & bit) != 0) entry.capabilities.add(key + ":" + slot + ":" + bit);
    }
  }

  static ArrayList<String[]> aghanimUpgrades(JsonReader j) throws IOException {
    ArrayList<String[]> rows = new ArrayList<>();
    if (j.peek() != JsonToken.BEGIN_ARRAY) throw new IOException("invalid upgrade list");
    j.beginArray();
    while (j.hasNext()) {
      if (rows.size() >= 32 || j.peek() != JsonToken.BEGIN_ARRAY)
        throw new IOException("invalid upgrade row");
      j.beginArray();
      String[] pair = new String[2]; // Scepter, Shard
      for (int i = 0; i < pair.length; i++) {
        pair[i] = upgradeState(j);
      }
      if (j.hasNext()) throw new IOException("too many upgrade states");
      j.endArray();
      rows.add(pair);
    }
    j.endArray();
    return rows;
  }

  // Track the precision of each item separately across reparses.
  static void indexUpgrades(ReplayCard e, ArrayList<String[]> rows) throws IOException {
    JSONArray heroes = e.card.optJSONArray("heroNames");
    if (rows.size() != heroes.length()) throw new IOException("upgrade count mismatch");
    for (int slot = 0; slot < rows.size(); slot++) {
      String[] pair = rows.get(slot);
      for (int item = 0; item < pair.length; item++) {
        String state = pair[item];
        if (state == null) continue;
        String key = "aghanim:" + slot + ":" + item;
        e.capabilities.add(key);
        if (state.equals("none")) continue;
        e.capabilities.add(key + ":active");
        if (state.equals("active")) continue;
        String hero = heroes.optString(slot);
        e.capabilities.add(key + ":" + ReplayExtras.upgrade(state).capability(hero, false));
      }
    }
  }
}
