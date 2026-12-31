package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.LibraryFixtures.*;

import java.io.*;
import java.nio.file.Files;
import java.util.*;

final class HeroBaneEncodingTest {
  static void check() throws Exception {
    File dir = Files.createTempDirectory("library-bane").toFile(), file = new File(dir, "incoming");
    try {
      String silencerState = "[100,500,1,1,0,22,91,3000,15,13,1,[100,12000,13000,15]]";
      String silencerBattle =
          ",\"battle\":{\"version\":1,\"names\":[],\"casts\":[],\"regions\":[],\"flights\":[],"
              + "\"channels\":[],\"moves\":[],\"links\":[],\"hits\":[],\"globals\":[],\"life\":[[0,1],[0,1]],"
              + "\"paths\":[[],[]],\"silencerStates\":["
              + silencerState
              + "]}";
      for (String base :
          List.of(
              silencerBattle.replace(",\"silencerStates\":[" + silencerState + "]", ""),
              silencerBattle)) {
        String bane = "[100,500,0,0,1,22,11,13,37,3000,0,0,0,[100,12000,13000,15,13000,14000,13]]";
        String withBane =
            base.replace("\"hits\":[]", "\"hits\":[],\"baneStates\":[" + bane + "]")
                .replace(
                    "\"names\":[],\"casts\":[]",
                    "\"names\":[\"bane_nightmare\"],\"casts\":[[100,0,0,1,15,11,13,22,3,1,0,6,0,13000,14000,3]]");
        playerFixture(file, withBane);
        ReplayLibrary.validate(file);
        require(
            ReplayLibrary.prepare(file, false).capabilities.contains("bane:1"),
            "record Bane states");
        for (String bad :
            List.of(
                bane.replace("500,0", "500,1"),
                bane.replace(",1,22,", ",2,22,"),
                bane.replace("11,13", "11,0"),
                bane.replace("14000,13", "14000,16"),
                bane.replace("[100,12000", "[99,12000"),
                bane.replace("100,500", "100,125502"))) {
          playerFixture(file, withBane.replace(bane, bad));
          try {
            ReplayLibrary.validate(file);
            throw new AssertionError("accepted invalid Bane interval " + bad);
          } catch (IOException expected) {
          }
        }
      }

    } finally {
      removeDirectory(dir);
    }
  }
}
