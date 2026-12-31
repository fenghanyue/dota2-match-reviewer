package io.github.fenghanyue.dotareplay;

import android.content.SharedPreferences;
import java.io.*;
import java.lang.reflect.Proxy;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.*;
import org.json.JSONArray;
import org.json.JSONObject;

/** Per-test preferences. Disk images have the same wire format as imported JSON. */
final class LibraryFixtures {
  static final String A = "9165234123", B = "9166522313";
  final Map<String, Object> preferences = new HashMap<>();

  SharedPreferences prefs() {
    return (SharedPreferences)
        Proxy.newProxyInstance(
            LibraryFixtures.class.getClassLoader(),
            new Class[] {SharedPreferences.class},
            (self, method, args) -> {
              switch (method.getName()) {
                case "getString":
                case "getBoolean":
                  return preferences.getOrDefault((String) args[0], args[1]);
                case "edit":
                  Map<String, Object> put = new HashMap<>();
                  Set<String> remove = new HashSet<>();
                  return Proxy.newProxyInstance(
                      LibraryFixtures.class.getClassLoader(),
                      new Class[] {SharedPreferences.Editor.class},
                      (editor, action, values) -> {
                        switch (action.getName()) {
                          case "putString":
                          case "putBoolean":
                            put.put((String) values[0], values[1]);
                            return editor;
                          case "remove":
                            remove.add((String) values[0]);
                            return editor;
                          case "apply":
                            for (String key : remove) preferences.remove(key);
                            preferences.putAll(put);
                            return null;
                          default:
                            throw new AssertionError(action.getName());
                        }
                      });
                default:
                  throw new AssertionError(method.getName());
              }
            });
  }

  static void require(boolean value, String message) {
    if (!value) throw new AssertionError(message);
  }

  static JSONObject decoded(ReplayLibrary lib) throws Exception {
    return new JSONObject(lib.describe());
  }

  static JSONObject card(ReplayLibrary lib, String id) throws Exception {
    JSONArray rows = decoded(lib).getJSONArray("matches");
    for (int i = 0; i < rows.length(); i++) {
      JSONObject row = rows.getJSONObject(i);
      if (row.getString("id").equals(id)) return row;
    }
    throw new AssertionError("missing " + id);
  }

  static File fixture(File p, String id, boolean map, int score) throws Exception {
    String value =
        "{\"schema\":1,\"id\":\""
            + id
            + "\",\"duration\":128.3,\"heroNames\":[\"bex\"],"
            + "\"winner\":3,\"teams\":[2],\"scores\":[1,"
            + score
            + "],\"frames\":[[1,0,[[2,3]]]],\"events\":[],\"summary\":[]"
            + (map ? ",\"mapBuild\":\"dota_v7053\"" : "")
            + "}";
    Files.write(p.toPath(), value.getBytes(StandardCharsets.UTF_8));
    return p;
  }

  static String publish(ReplayLibrary lib, File p, boolean parsed, String expected)
      throws Exception {
    ReplayLibrary.validate(p);
    ReplayLibrary.Entry entry = ReplayLibrary.prepare(p, parsed);
    ReplayLibrary.sync(p);
    try {
      return lib.publish(p, entry, expected);
    } finally {
      p.delete();
    }
  }

  static int score(ReplayLibrary lib, String id) throws Exception {
    return card(lib, id).getJSONArray("scores").getInt(1);
  }

  static File playerFixture(File pending, String fields) throws IOException {
    String value =
        "{\"schema\":1,\"id\":\""
            + A
            + "\",\"duration\":125.5,\"heroNames\":[\"axe\",\"invoker\"],"
            + "\"teams\":[2,3],\"scores\":[7,8],\"frames\":[[1,0,[[2,3]]]],\"events\":[],"
            + "\"summary\":[[20,7,8,5,14000],[12,null,7,3]]"
            + fields
            + "}";
    Files.writeString(pending.toPath(), value);
    return pending;
  }

  static String frameStream(File file) throws Exception {
    String legacy = Files.readString(fixture(file, A, true, 4).toPath());
    String extended =
        legacy
            .replace("1,4", "1,9")
            .replace("[[2,3]]]]", "[[2,3]],[]],[2,0.1,[[-1,6]],[]],[3,0.2,[0],[]]]");
    String versioned =
        extended.substring(0, extended.length() - 1)
            + ",\"frameDeltas\":1,\"battle\":{\"version\":1,\"names\":[],\"casts\":[],"
            + "\"regions\":[],\"flights\":[],\"channels\":[],\"moves\":[],\"links\":[],\"hits\":[],"
            + "\"globals\":[],\"life\":[[0,1]],\"paths\":[[-1,2,3,100,4,0]]}}";
    return versioned;
  }

  static String mappedStream(File file) throws Exception {
    String versioned = frameStream(file);
    String lane = "[321,0,0,2,1001,0,100,200,100,-300,200,-10,80]";
    String mapped =
        versioned.substring(0, versioned.length() - 1)
            + ",\"creeps\":{\"version\":1,\"tracks\":["
            + lane
            + "],\"names\":[\"npc_dota_creep_goodguys_melee\"]}}";
    return mapped;
  }

  static void removeDirectory(File dir) throws IOException {
    try (java.util.stream.Stream<java.nio.file.Path> files = Files.walk(dir.toPath())) {
      files.sorted(Comparator.reverseOrder()).forEach(path -> path.toFile().delete());
    }
  }
}
