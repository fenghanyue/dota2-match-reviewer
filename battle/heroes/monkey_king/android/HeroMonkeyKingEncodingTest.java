package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.LibraryFixtures.*;

import java.io.*;
import java.nio.file.Files;
import java.util.*;

final class HeroMonkeyKingEncodingTest {
  static void check() throws Exception {
    File dir = Files.createTempDirectory("library-monkey_king").toFile(),
        file = new File(dir, "incoming");
    try {
      LibraryFixtures store = new LibraryFixtures();
      ReplayLibrary lib = new ReplayLibrary(dir, store.prefs());
      String mapped = mappedStream(file);
      Files.writeString(file.toPath(), mapped);
      publish(lib, file, false, null);
      lib.savePosition(A, 40);
      File stored = new File(dir, "replay-library/" + A + ".json");
      String marks = "[100,400,0,0]";
      String swap = "[149,300,0,0,12000,13000,12100,13200]";
      String monkey =
          mapped.replace(
              "\"names\":[],\"casts\":[]",
              "\"names\":[\"monkey_king_transfiguration\"],\"casts\":[[100,0,0,-1,15,66,77,0,44,1,0,6,0,12000,13000,42]],"
                  + "\"heroMarks\":["
                  + marks
                  + "],\"swaps\":["
                  + swap
                  + "]");
      Files.writeString(file.toPath(), monkey);
      ReplayLibrary.validate(file);
      require(
          ReplayLibrary.prepare(file, false).capabilities.contains("monkeyKing:1"),
          "record Monkey King layer");
      for (String bad :
          List.of(
              monkey.replace(marks, "[100,100,0,0]"),
              monkey.replace(marks, "[100,400,1,0]"),
              monkey.replace(marks, "[100,400,0,9]"),
              monkey.replace(swap, "[149,300,1,0,12000,13000,12100,13200]"),
              monkey.replace(swap, "[149,300,0,0,0,13000,12100,13200]"))) {
        Files.writeString(file.toPath(), bad);
        try {
          publish(lib, file, true, A);
          throw new AssertionError("accepted invalid Monkey King layer");
        } catch (IOException expected) {
        }
      }
      Files.writeString(file.toPath(), monkey);
      publish(lib, file, false, null);
      Files.writeString(file.toPath(), mapped);
      publish(lib, file, true, A);
      require(
          Files.readString(stored.toPath()).equals(monkey)
              && card(lib, A).getDouble("resume") == 40,
          "older replay preserves Monkey King layer and progress");

    } finally {
      removeDirectory(dir);
    }
  }
}
