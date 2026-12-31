package io.github.fenghanyue.dotareplay;

import java.util.HashSet;
import java.util.Set;
import org.json.JSONObject;

/** One compact entry. The original replay remains authoritative. */
class ReplayCard {
  final JSONObject card = new JSONObject();
  final Set<String> capabilities = new HashSet<>();
  String id;
  int nativeRevision;
  long mtime;

  static void put(JSONObject j, String key, Object value) {
    try {
      j.put(key, value);
    } catch (org.json.JSONException e) {
      throw new IllegalArgumentException(key, e);
    }
  }
}
