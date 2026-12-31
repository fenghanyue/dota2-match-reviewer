package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.LibraryFixtures.*;

import java.io.*;
import java.nio.file.Files;
import java.util.*;

final class HeroWindrunnerEncodingTest {
  static void check() throws Exception {
    File dir = Files.createTempDirectory("library-windrunner").toFile(),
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
        String pair = "[100,500,0,1,22,1,71,23,0,72,[100,12000,13000,13,14000,15000,15]]";
        String wind =
            base.replace("\"names\":[]", "\"names\":[\"windrunner_shackleshot\"]")
                .replace(
                    "\"casts\":[]", "\"casts\":[[50,0,0,1,15,55,12,22,0,1,0,6,0,12000,13000,0]]")
                .replace("\"hits\":[]", "\"hits\":[],\"windTargets\":[" + pair + "]");
        playerFixture(file, wind);
        ReplayLibrary.validate(file);
        require(
            ReplayLibrary.prepare(file, false).capabilities.contains("windTargets:1"),
            "record Windranger targets");
        playerFixture(file, wind.replace("0,1,22,1,71,23,0,72", "0,0,22,1,71,0,-1,0"));
        ReplayLibrary.validate(file);
        for (String bad :
            List.of(
                pair.replace("0,1,22", "1,1,22"),
                pair.replace("0,1,22", "0,3,22"),
                pair.replace("23,0,72", "22,0,72"),
                pair.replace("23,0,72", "23,2,72"),
                pair.replace("23,0,72", "23,0,0"),
                pair.replace("15000,15", "15000,16"),
                pair.replace("100,500", "100,125502"),
                pair.replace("[100,12000", "[110,12000"),
                pair.replace("15000,15", "15000"),
                pair.replace("14000,15000", "0,15000"))) {
          playerFixture(file, wind.replace(pair, bad));
          try {
            ReplayLibrary.validate(file);
            throw new AssertionError("accepted invalid Windranger endpoints " + bad);
          } catch (IOException expected) {
          }
        }
      }

    } finally {
      removeDirectory(dir);
    }
  }
}
