package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.LibraryFixtures.*;

import java.io.*;
import java.nio.file.Files;
import java.util.*;

final class ItemSheepstickEncodingTest {
  static void check() throws Exception {
    File dir = Files.createTempDirectory("library-item_sheepstick").toFile(),
        file = new File(dir, "incoming");
    try {
      LibraryFixtures store = new LibraryFixtures();
      ReplayLibrary lib = new ReplayLibrary(dir, store.prefs());
      String versioned = frameStream(file);
      for (String bad :
          List.of(
              versioned
                  .replace("\"hits\":[]", "\"hits\":[[1,0,2,3,0,0,0,1,2,0,0,0,0,42]]")
                  .replace("\"names\":[]", "\"names\":[\"item_sheepstick\"]"))) {
        Files.writeString(file.toPath(), bad);
        try {
          publish(lib, file, true, A);
          throw new AssertionError("accepted invalid Hex cast reference");
        } catch (IOException expected) {
        }
      }

    } finally {
      removeDirectory(dir);
    }
  }
}
