package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.LibraryFixtures.*;

import java.io.*;
import java.nio.file.Files;
import java.util.*;

final class HeroLoneDruidEncodingTest {
  static void check() throws Exception {
    File dir = Files.createTempDirectory("library-lone_druid").toFile(),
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
        String bear = "[0,500,1,22,[0,12000,13000,15],[0,100,450,10]]";
        String withBear =
            base.replace(
                "\"hits\":[]",
                "\"hits\":[],\"spiritBears\":[" + bear + ",[500,601,1,22,[],[500,100]]]");
        playerFixture(file, withBear);
        ReplayLibrary.validate(file);
        require(
            ReplayLibrary.prepare(file, false).capabilities.contains("spiritBears:1"),
            "record Spirit Bear lifetimes");
        for (String bad :
            List.of(
                bear.replace("500,1", "501,1"),
                bear.replace("500,1", "500,2"),
                bear.replace(",22,", ",0,"),
                bear.replace("13000,15", "13000,16"),
                bear.replace("[0,12000", "[1,12000"),
                bear.replace("450,10", "500,10"),
                bear.replace("450,10", "0,10"),
                bear.replace("450,10", "450,101"),
                bear.replace("[0,100,450,10]", "[]"))) {
          playerFixture(file, withBear.replace(bear, bad));
          try {
            ReplayLibrary.validate(file);
            throw new AssertionError("accepted invalid bear " + bad);
          } catch (IOException expected) {
          }
        }
      }

    } finally {
      removeDirectory(dir);
    }
  }
}
