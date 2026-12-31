package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.LibraryFixtures.*;

import java.io.*;
import java.nio.file.Files;
import java.util.*;

final class HeroWitchDoctorEncodingTest {
  static void check() throws Exception {
    File dir = Files.createTempDirectory("library-witch_doctor").toFile(),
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
      Files.writeString(file.toPath(), monkey);
      publish(lib, file, false, null);
      Files.writeString(file.toPath(), medusa);
      publish(lib, file, false, null);
      String ward = "[100,500,0,0,22,12000,13000,400,15,15,[100,12000,13000,15]]";
      String witch = medusa.replace("\"hits\":[]", "\"deathWards\":[" + ward + "],\"hits\":[]");
      Files.writeString(file.toPath(), witch);
      ReplayLibrary.validate(file);
      require(
          ReplayLibrary.prepare(file, false).capabilities.contains("witchDoctorWard:1"),
          "record Witch Doctor ward layer");
      for (String bad :
          List.of(
              ward.replace("100,500", "100,100"),
              ward.replace("100,500", "100,10000000"),
              ward.replace("500,0,0", "500,2,0"),
              ward.replace("500,0,0", "500,0,3"),
              ward.replace(",22,", ",16777215,"),
              ward.replace("[100,12000", "[500,12000"),
              ward.replace("13000,15]", "13000,16]"),
              ward.replace("13000,15]", "13000]"))) {
        Files.writeString(file.toPath(), witch.replace(ward, bad));
        try {
          publish(lib, file, true, A);
          throw new AssertionError("accepted invalid Witch Doctor ward layer");
        } catch (IOException expected) {
        }
      }
      Files.writeString(file.toPath(), witch);
      publish(lib, file, false, null);
      Files.writeString(file.toPath(), medusa);
      publish(lib, file, true, A);
      require(
          Files.readString(stored.toPath()).equals(witch) && card(lib, A).getDouble("resume") == 40,
          "older replay preserves Witch Doctor ward layer and progress");

    } finally {
      removeDirectory(dir);
    }
  }
}
