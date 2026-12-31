package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.LibraryFixtures.*;

import java.io.*;
import java.nio.file.Files;
import java.util.*;

final class HeroUndyingEncodingTest {
  static void check() throws Exception {
    File dir = Files.createTempDirectory("library-undying").toFile(),
        file = new File(dir, "incoming");
    try {
      LibraryFixtures store = new LibraryFixtures();
      ReplayLibrary lib = new ReplayLibrary(dir, store.prefs());
      String mapped = mappedStream(file);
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
      String tomb = "[100,500,41,0,22,12000,13000,30000,15,777,[100,12000,13000,15]]";
      String undead = medusa.replace("\"hits\":[]", "\"deathTombs\":[" + tomb + "],\"hits\":[]");
      Files.writeString(file.toPath(), undead);
      ReplayLibrary.validate(file);
      require(
          ReplayLibrary.prepare(file, false).capabilities.contains("undyingDeathTomb:1"),
          "record death talent Tombstone");
      for (String bad :
          List.of(
              tomb.replace("100,500", "100,100"),
              tomb.replace("100,500", "100,10000000"),
              tomb.replace("500,41,0", "500,0,0"),
              tomb.replace("500,41,0", "500,41,3"),
              tomb.replace(",22,", ",16777215,"),
              tomb.replace("[100,12000", "[500,12000"),
              tomb.replace(",777,", ",0,"),
              tomb.replace(",30000,", ",0,"),
              tomb.replace("13000,15]", "13000,16]"),
              tomb.replace("13000,15]", "13000]"))) {
        Files.writeString(file.toPath(), undead.replace(tomb, bad));
        try {
          publish(lib, file, true, A);
          throw new AssertionError("accepted invalid death talent Tombstone");
        } catch (IOException expected) {
        }
      }

    } finally {
      removeDirectory(dir);
    }
  }
}
