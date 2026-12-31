package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.LibraryFixtures.*;

import java.io.*;
import java.nio.file.Files;
import java.util.*;

final class HeroSniperEncodingTest {
  static void check() throws Exception {
    File dir = Files.createTempDirectory("library-sniper").toFile(),
        file = new File(dir, "incoming");
    try {
      LibraryFixtures store = new LibraryFixtures();
      ReplayLibrary lib = new ReplayLibrary(dir, store.prefs());
      String versioned = frameStream(file);
      String passive =
          versioned.replace(
              "\"names\":[]",
              "\"names\":[\"sniper_keen_scope\",\"modifier_sniper_keen_scope\"],"
                  + "\"innates\":[[100,400,0,22,33,0,1,77,2]]");
      Files.writeString(file.toPath(), passive);
      ReplayLibrary.validate(file);
      for (String bad :
          List.of(
              passive.replace("100,400,0,22", "100,100,0,22"),
              passive.replace("100,400,0,22", "100,400,1,22"),
              passive.replace("22,33,0,1,77", "22,33,0,2,77"),
              passive.replace("22,33,0,1,77", "22,16777215,0,1,77"),
              passive.replace("0,1,77,2", "0,1,77,1.5"))) {
        Files.writeString(file.toPath(), bad);
        try {
          publish(lib, file, true, A);
          throw new AssertionError("accepted invalid Keen Scope evidence");
        } catch (IOException expected) {
        }
      }

    } finally {
      removeDirectory(dir);
    }
  }
}
