package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.LibraryFixtures.*;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.*;
import org.json.JSONObject;

final class ReplayStorageTest {
  static void directoryRetry() throws Exception {
    LibraryFixtures store = new LibraryFixtures();
    File dir = Files.createTempDirectory("library-retry").toFile(),
        folder = new File(dir, "replay-library");
    try {
      require(folder.createNewFile(), "obstruct library directory");
      ReplayLibrary lib = new ReplayLibrary(dir, store.prefs());
      lib.warm();
      JSONObject failure = decoded(lib);
      require(
          failure.has("error") && !failure.has("matches"),
          "unavailable directory is not an empty library");
      require(folder.delete(), "remove obstruction");
      JSONObject empty = decoded(lib);
      require(
          !empty.has("error")
              && empty.getJSONArray("matches").length() == 0
              && empty.getLong("totalBytes") == 0,
          "retry on the same instance opens an empty library");
    } finally {
      folder.delete();
      dir.delete();
      store.preferences.clear();
    }
  }

  static void migration() throws Exception {
    LibraryFixtures store = new LibraryFixtures();
    File dir = Files.createTempDirectory("library14").toFile(), stage = new File(dir, "incoming");
    File original = new File(dir, "input.dem");
    Files.write(original.toPath(), new byte[] {10, 20, 30});
    File legacy = fixture(new File(dir, "imported-replay.json"), A, false, 5);
    ReplayLibrary lib = new ReplayLibrary(dir, store.prefs());
    require(lib.latest().equals(A) && !legacy.exists(), "migrate legacy atomically");
    require(score(lib, A) == 5, "legacy card metadata");
    publish(lib, fixture(stage, B, false, 6), false, null);
    publish(lib, fixture(stage, B, true, 8), false, null);
    require(
        score(lib, B) == 8,
        "desktop-only fresh JSON upgrades a legacy JSON by adding a proven map");
    require(lib.contains(A) && lib.contains(B), "two concurrently stored matches");
    publish(lib, fixture(stage, B, true, 7), true, null);
    require(score(lib, B) == 8, "same-capability duplicate opens stored replay");
    publish(lib, fixture(stage, A, true, 9), true, null);
    require(score(lib, A) == 9, "fresh native parse with richer map upgrades legacy");
    publish(lib, fixture(stage, A, false, 1), false, null);
    require(score(lib, A) == 9, "older JSON cannot downgrade");
    // New links and moves reuse existing layer names. An on-device
    // reimport must be able to upgrade those rows with the same index.
    JSONObject prior = new JSONObject((String) store.preferences.get("meta:" + A));
    lib.savePosition(A, 42.5);
    store.preferences.put("meta:" + A, prior.put("nativeRevision", 11).toString());
    lib = new ReplayLibrary(dir, store.prefs());
    publish(lib, fixture(stage, A, true, 11), true, null);
    require(score(lib, A) == 11, "reimport upgrades pre-58 battle rows");
    require(
        card(lib, A).getDouble("resume") == 42.5, "upgrading battle rows keeps the saved position");
    lib.savePosition(A, 51.25);
    prior = new JSONObject((String) store.preferences.get("meta:" + A));
    store.preferences.put("meta:" + A, prior.put("nativeRevision", 12).toString());
    lib = new ReplayLibrary(dir, store.prefs());
    publish(lib, fixture(stage, A, true, 12), true, null);
    require(
        score(lib, A) == 12 && score(lib, B) == 8 && card(lib, A).getDouble("resume") == 51.25,
        "reimport upgrades Luna, Magnus and Mars rows in place and preserves progress");
    publish(lib, fixture(stage, A, true, 13), true, null);
    require(score(lib, A) == 12, "same exporter still deduplicates");
    publish(lib, fixture(stage, A, true, 10), true, A);
    require(
        score(lib, A) == 10 && score(lib, B) == 8,
        "explicit comparable reparse only updates requested match");
    try {
      publish(lib, fixture(stage, B, true, 3), true, A);
      throw new AssertionError("wrong match accepted");
    } catch (IOException expected) {
    }
    require(score(lib, A) == 10 && score(lib, B) == 8, "wrong match preserved both");
    fixture(stage, A, true, 13);
    ReplayLibrary.Entry failed = ReplayLibrary.prepare(stage, true);
    stage.delete();
    try {
      lib.publish(stage, failed, A);
      throw new AssertionError("missing rename source accepted");
    } catch (IOException expected) {
    }
    require(score(lib, A) == 10, "failed publish preserved old replay");
    lib.savePosition(A, Double.POSITIVE_INFINITY);
    lib.savePosition(A, 47.25);
    lib.savePosition(B, 500);
    ReplayLibrary reopened = new ReplayLibrary(dir, store.prefs());
    require(card(reopened, A).getDouble("resume") == 47.25, "resume retained");
    require(card(reopened, B).getDouble("resume") == 128.3, "resume clamped");
    long bytes = decoded(reopened).getLong("totalBytes");
    require(
        bytes == card(reopened, A).getLong("bytes") + card(reopened, B).getLong("bytes"),
        "payload bytes");
    require(reopened.latest().equals(A), "latest successfully replaced match");
    try (InputStream in = reopened.read(B)) {
      require(in.read() == '{', "strict requested file");
    }
    require(!reopened.delete("../" + A) && !reopened.delete("0" + A), "forbidden path/id");
    require(reopened.delete(A) && !reopened.contains(A) && reopened.contains(B), "single delete");
    require(Files.readAllBytes(original.toPath())[2] == 30, "original DEM untouched");
    store.preferences.remove("meta:" + B);
    require(
        new ReplayLibrary(dir, store.prefs()).contains(B),
        "index rebuilt after interrupted metadata write");
    stage = new File(dir, "imported-replay.json");
    Files.write(stage.toPath(), "invalid".getBytes(StandardCharsets.UTF_8));
    store.preferences.remove("legacyMigrated");
    require(
        new ReplayLibrary(dir, store.prefs()).contains(B) && stage.isFile(),
        "unreadable legacy retained");
    for (File f : Objects.requireNonNull(new File(dir, "replay-library").listFiles())) f.delete();
    new File(dir, "replay-library").delete();
    original.delete();
    stage.delete();
    dir.delete();
    System.out.println(
        "PASS native replay library migration, two-match isolation, idempotence, upgrades,"
            + " failures, resume, deletion, and index recovery");
  }
}
