package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.LibraryFixtures.*;

import java.io.*;
import java.nio.file.Files;
import java.util.*;

final class HeroMedusaEncodingTest {
  static void check() throws Exception {
    File dir = Files.createTempDirectory("library-medusa").toFile(),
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
      publish(lib, file, false, null);
      String gaze = "[100,450,0,0,0,22,22,15,1,350,15,15,1200,[]]";
      String clone = "[120,280,2,0,0,23,22,16,1,160,15,15,0,[120,12000,13000,15]]";
      String medusa =
          monkey.replace(
              "\"names\":[\"monkey_king_transfiguration\"]",
              "\"names\":[\"monkey_king_transfiguration\",\"medusa_stone_gaze\"],\"medusaGaze\":["
                  + gaze
                  + ","
                  + clone
                  + "]");
      Files.writeString(file.toPath(), medusa);
      ReplayLibrary.validate(file);
      require(
          ReplayLibrary.prepare(file, false).capabilities.contains("medusa:1"),
          "record Medusa layer");
      for (String bad :
          List.of(
              medusa.replace(gaze, gaze.replace("100,450", "100,100")),
              medusa.replace(gaze, gaze.replace("22,22", "22,23")),
              medusa.replace(gaze, gaze.replace("1200", "1199")),
              medusa.replace(clone, clone.replace("23,22,16,1", "23,22,16,2")),
              medusa.replace(clone, clone.replace("[120,12000,13000,15]", "[]")),
              medusa.replace(clone, clone.replace("13000,15", "13000,16")),
              medusa.replace(clone, clone.replace("[120,12000", "[280,12000")))) {
        Files.writeString(file.toPath(), bad);
        try {
          publish(lib, file, true, A);
          throw new AssertionError("accepted invalid Medusa layer");
        } catch (IOException expected) {
        }
      }
      Files.writeString(file.toPath(), medusa);
      publish(lib, file, false, null);
      Files.writeString(file.toPath(), monkey);
      publish(lib, file, true, A);
      require(
          Files.readString(stored.toPath()).equals(medusa)
              && card(lib, A).getDouble("resume") == 40,
          "older replay preserves Medusa layer and progress");

    } finally {
      removeDirectory(dir);
    }
  }
}
