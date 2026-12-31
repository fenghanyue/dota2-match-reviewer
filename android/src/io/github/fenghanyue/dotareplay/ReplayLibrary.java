package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayCard.*;

import android.content.SharedPreferences;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONObject;

/** The replay file is authoritative; preferences are a rebuildable compact index. */
final class ReplayLibrary {
  private final File folder, legacy;
  private final SharedPreferences prefs;
  private final Map<String, Entry> matches = new HashMap<>();
  private boolean loaded;
  private static ReplayLibrary instance;

  static synchronized ReplayLibrary get(File files, SharedPreferences prefs) {
    if (instance == null) instance = new ReplayLibrary(files, prefs);
    return instance;
  }

  static final class Entry extends ReplayCard {}

  // Only app-produced exports receive a revision. Bump when a future native
  // exporter delivers additional capabilities not represented in this index.
  private static final int NATIVE_REVISION = 13;
  private static final int INDEX_VERSION = 4;

  ReplayLibrary(File files, SharedPreferences prefs) {
    this.folder = new File(files, "replay-library");
    this.legacy = new File(files, "imported-replay.json");
    this.prefs = prefs;
  }

  static boolean validId(String id) {
    return ReplaySource.validId(id);
  }

  private File file(String id) {
    return new File(folder, id + ".json");
  }

  private static void setFile(Entry e, File file, long imported) {
    put(e.card, "bytes", file.length());
    put(e.card, "importedAt", imported);
    e.mtime = file.lastModified();
  }

  static Entry prepare(File data, boolean nativeInput) throws IOException {
    return ReplayIndexReader.prepare(new Entry(), data, nativeInput ? NATIVE_REVISION : 0);
  }

  static void validate(File file) throws IOException {
    ReplayFileValidator.validate(file);
  }

  private Entry readCached(File file, String id) {
    try {
      JSONObject stored = new JSONObject(prefs.getString("meta:" + id, ""));
      JSONObject card = stored.getJSONObject("card");
      if (!id.equals(card.getString("id"))
          || file.length() != card.getLong("bytes")
          || file.lastModified() != stored.getLong("mtime")) return null;
      // Rebuild old indexes from the local export without discarding either
      // the native downgrade guard or the original import timestamp.
      if (stored.optInt("indexVersion") != INDEX_VERSION
          || card.optJSONArray("steamIds") == null
          || card.optJSONArray("kda") == null
          || card.optJSONArray("teamTags") == null
          || !card.has("leagueId")) {
        Entry rebuilt = prepare(file, false);
        if (!id.equals(rebuilt.id)) return null;
        rebuilt.nativeRevision = stored.optInt("nativeRevision");
        setFile(rebuilt, file, card.optLong("importedAt", file.lastModified()));
        persist(rebuilt);
        return rebuilt;
      }
      Entry e = new Entry();
      e.id = id;
      for (java.util.Iterator<String> keys = card.keys(); keys.hasNext(); ) {
        String key = keys.next();
        put(e.card, key, card.get(key));
      }
      e.mtime = stored.getLong("mtime");
      e.nativeRevision = stored.optInt("nativeRevision");
      JSONArray caps = stored.getJSONArray("capabilities");
      for (int i = 0; i < caps.length(); i++) e.capabilities.add(caps.getString(i));
      return e;
    } catch (org.json.JSONException | IOException | RuntimeException e) {
      return null;
    }
  }

  private void persist(Entry e) {
    JSONObject j = new JSONObject();
    put(j, "indexVersion", INDEX_VERSION);
    put(j, "card", e.card);
    put(j, "mtime", e.mtime);
    put(j, "nativeRevision", e.nativeRevision);
    put(j, "capabilities", new JSONArray(e.capabilities));
    prefs.edit().putString("meta:" + e.id, j.toString()).apply();
  }

  synchronized void warm() {
    if (loaded) return;
    File[] files;
    try {
      if (!folder.isDirectory() && !folder.mkdirs()) return;
      files = folder.listFiles();
    } catch (SecurityException denied) {
      return;
    }
    if (files == null) return; // Retry on the next request instead of caching an empty library.
    loaded = true;
    for (File f : files) {
      String name = f.getName();
      if (!name.endsWith(".json") || !f.isFile()) continue;
      String id = name.substring(0, name.length() - 5);
      if (!validId(id)) continue;
      Entry e = readCached(f, id);
      if (e == null)
        try {
          validate(f);
          e = prepare(f, false);
          if (!id.equals(e.id)) continue;
          setFile(e, f, f.lastModified());
          persist(e);
        } catch (IOException | RuntimeException bad) {
          continue;
        }
      matches.put(id, e);
    }
    if (legacy.isFile() && !prefs.getBoolean("legacyMigrated", false))
      try {
        validate(legacy);
        Entry e = prepare(legacy, false);
        if (!matches.containsKey(e.id) && !file(e.id).exists()) {
          long imported = legacy.lastModified();
          if (legacy.renameTo(file(e.id))) {
            setFile(e, file(e.id), imported);
            matches.put(e.id, e);
            persist(e);
            prefs.edit().putBoolean("legacyMigrated", true).apply();
          }
        } else if (matches.containsKey(e.id))
          prefs.edit().putBoolean("legacyMigrated", true).apply();
      } catch (IOException | RuntimeException ignored) {
        /* Keep unreadable legacy data untouched. */
      }
  }

  private double resume(Entry e) {
    try {
      return Math.max(
          0,
          Math.min(
              e.card.optDouble("duration", 0),
              Double.parseDouble(prefs.getString("resume:" + e.id, "0"))));
    } catch (RuntimeException ignored) {
      return 0;
    }
  }

  private ArrayList<Entry> ordered() {
    ArrayList<Entry> entries = new ArrayList<>(matches.values());
    Collections.sort(
        entries,
        Comparator.<Entry>comparingLong(x -> x.card.optLong("importedAt"))
            .reversed()
            .thenComparing(x -> x.id));
    return entries;
  }

  synchronized String describe() {
    warm();
    if (!loaded) return "{\"error\":\"library_unavailable\"}";
    long bytes = 0;
    JSONArray cards = new JSONArray();
    JSONObject root = new JSONObject();
    for (Entry e : ordered()) {
      bytes += e.card.optLong("bytes");
      put(e.card, "resume", resume(e));
      cards.put(e.card);
    }
    put(root, "matches", cards);
    put(root, "totalBytes", bytes);
    return root.toString();
  }

  synchronized boolean contains(String id) {
    warm();
    return validId(id) && matches.containsKey(id);
  }

  synchronized String latest() {
    warm();
    ArrayList<Entry> e = ordered();
    return e.isEmpty() ? null : e.get(0).id;
  }

  synchronized InputStream read(String id) throws IOException {
    if (id == null) id = latest();
    if (!contains(id)) throw new IOException("unknown replay");
    return new FileInputStream(file(id));
  }

  synchronized boolean delete(String id) {
    if (!contains(id) || !file(id).delete()) return false;
    matches.remove(id);
    prefs.edit().remove("resume:" + id).remove("meta:" + id).apply();
    return true;
  }

  synchronized void savePosition(String id, double at) {
    if (!contains(id) || !Double.isFinite(at)) return;
    Entry e = matches.get(id);
    double time = Math.max(0, Math.min(at, e.card.optDouble("duration", 0)));
    if (Math.abs(resume(e) - time) < 0.05) return;
    prefs.edit().putString("resume:" + id, Double.toString(time)).apply();
  }

  static void sync(File pending) throws IOException {
    try (java.io.RandomAccessFile fd = new java.io.RandomAccessFile(pending, "rw")) {
      fd.getFD().sync();
    }
  }

  synchronized String publish(File pending, Entry entry, String expectedId) throws IOException {
    warm();
    if (expectedId != null && !expectedId.equals(entry.id))
      throw new IOException("different match");
    File dest = file(entry.id);
    Entry old = matches.get(entry.id);
    if (old != null) {
      boolean noLoss = entry.capabilities.containsAll(old.capabilities);
      boolean richer =
          noLoss
              && (entry.capabilities.size() > old.capabilities.size()
                  || (old.nativeRevision > 0 && entry.nativeRevision > old.nativeRevision));
      boolean protectsNative = entry.nativeRevision >= old.nativeRevision;
      if (!noLoss || !protectsNative || (expectedId == null && !richer)) return old.id;
    } else if (dest.exists()) throw new IOException("unreadable previous replay");
    // The caller syncs the staged contents; rename never unlinks the old replay first.
    if (!pending.renameTo(dest)) throw new IOException("replay storage unavailable");
    setFile(entry, dest, System.currentTimeMillis());
    matches.put(entry.id, entry);
    persist(entry);
    return entry.id;
  }
}
