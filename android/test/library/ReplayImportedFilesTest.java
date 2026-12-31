package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.LibraryFixtures.*;

import java.io.*;
import java.nio.file.Files;
import java.util.*;
import org.json.JSONObject;

final class ReplayImportedFilesTest {
  static void realFixtures(String[] paths) throws Exception {
    LibraryFixtures store = new LibraryFixtures();
    File dir = Files.createTempDirectory("library14-real").toFile();
    try {
      String first = null;
      Set<String> all = new HashSet<>();
      ReplayLibrary library = new ReplayLibrary(dir, store.prefs());
      for (String path : paths) {
        File replay = new File(path);
        File pending = Files.createTempFile(dir.toPath(), "pending", ".new").toFile();
        Files.copy(
            replay.toPath(), pending.toPath(), java.nio.file.StandardCopyOption.REPLACE_EXISTING);
        ReplayLibrary.validate(pending);
        ReplayLibrary.Entry e = ReplayLibrary.prepare(pending, true);
        require(all.add(e.id), "fixtures must be different matches");
        if (first == null) first = e.id;
        ReplayLibrary.sync(pending);
        require(library.publish(pending, e, null).equals(e.id), "real import id");
        require(card(library, e.id).getLong("bytes") == replay.length(), "real replay bytes");
        JSONObject row = card(library, e.id);
        int players = row.getJSONArray("heroNames").length();
        require(
            row.getJSONArray("steamIds").length() == players
                && row.getJSONArray("kda").length() == players,
            "player slots");
        System.out.println("imported actual " + e.id + " " + e.card.getJSONArray("scores"));
      }
      library.savePosition(first, 64.5);
      ReplayLibrary restarted = new ReplayLibrary(dir, store.prefs());
      require(
          decoded(restarted).getJSONArray("matches").length() == all.size(),
          "real fixtures after restart");
      require(card(restarted, first).getDouble("resume") == 64.5, "real resume");
      require(restarted.delete(first), "delete one imported fixture");
      require(
          decoded(restarted).getJSONArray("matches").length() == all.size() - 1,
          "only one real fixture deleted");
    } finally {
      try (java.util.stream.Stream<java.nio.file.Path> pathsInDir = Files.walk(dir.toPath())) {
        pathsInDir.sorted(Comparator.reverseOrder()).forEach(f -> f.toFile().delete());
      }
      store.preferences.clear();
    }
  }
}
