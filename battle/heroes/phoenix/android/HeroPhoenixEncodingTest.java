package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.LibraryFixtures.*;

import java.io.*;
import java.nio.file.Files;
import java.util.*;

final class HeroPhoenixEncodingTest {
  static void check() throws Exception {
    File dir = Files.createTempDirectory("library-phoenix").toFile(),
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
        String phxEgg =
            "[100,900,2,0,0,21,6000,1200,1,0,[100,12000,13000,15,10,10,200,12000,13000,15,8,10]]";
        String phxBattle =
            base.replace("\"names\":[]", "\"names\":[\"phoenix_supernova\"]")
                .replace(
                    "\"casts\":[]", "\"casts\":[[100,0,0,1,15,21,31,22,10,1,0,6,0,12000,13000,0]]")
                .replace("\"hits\":[]", "\"hits\":[],\"phoenixCues\":[" + phxEgg + "]");
        playerFixture(file, phxBattle);
        ReplayLibrary.validate(file);
        for (String bad :
            List.of(
                phxEgg.replace("100,900", "100,100"),
                phxEgg.replace("100,900", "100,125502"),
                phxEgg.replace("0,0,21", "0,2,21"),
                phxEgg.replace("1200,1", "1200,0"),
                phxEgg.replace("13000,15", "13000,16"),
                phxEgg.replace(",8,10", ",12,10"),
                phxEgg.replace("200,12000", "100,12000"),
                phxEgg.replace("200,12000", "900,12000"),
                phxEgg.replace("8,10", "8"))) {
          playerFixture(file, phxBattle.replace(phxEgg, bad));
          try {
            ReplayLibrary.validate(file);
            throw new AssertionError("accepted invalid Phoenix cue " + bad);
          } catch (IOException expected) {
          }
        }
      }

    } finally {
      removeDirectory(dir);
    }
  }
}
