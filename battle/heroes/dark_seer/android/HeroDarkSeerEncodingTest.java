package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.LibraryFixtures.*;

import java.io.*;
import java.nio.file.Files;
import java.util.*;

final class HeroDarkSeerEncodingTest {
  static void check() throws Exception {
    File dir = Files.createTempDirectory("library-dark_seer").toFile(),
        file = new File(dir, "incoming");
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
        String replica = "[100,500,1,0,1,22,91,330,17,11,[100,12000,13000,15]]";
        String withReplica =
            base.replace("\"hits\":[]", "\"hits\":[],\"seerUnits\":[" + replica + "]");
        playerFixture(file, withReplica);
        ReplayLibrary.validate(file);
        require(
            ReplayLibrary.prepare(file, false).capabilities.contains("seerUnits:1"),
            "keep native replica track");
        for (String bad :
            List.of(
                replica.replace("500,1", "500,7"),
                replica.replace("100,500", "100,125502"),
                replica.replace("13000,15", "13000,16"),
                replica.replace("22,91", "22,0"),
                replica.replace("[100,12000", "[600,12000"),
                replica.replace("0,1,22", "0,2,22"))) {
          playerFixture(file, withReplica.replace(replica, bad));
          try {
            ReplayLibrary.validate(file);
            throw new AssertionError("accepted invalid replica " + bad);
          } catch (IOException expected) {
          }
        }
      }

    } finally {
      removeDirectory(dir);
    }
  }
}
