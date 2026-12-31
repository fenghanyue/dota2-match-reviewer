package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.LibraryFixtures.*;

import java.io.*;
import java.nio.file.Files;
import java.util.*;

final class HeroDazzleEncodingTest {
  static void check() throws Exception {
    File dir = Files.createTempDirectory("library-dazzle").toFile(),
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
        String dazzle = "[100,500,1,22,23,0,12000,[100,12000,13000,13,14000,15000,15]]";
        String withProjection =
            base.replace("\"hits\":[]", "\"hits\":[],\"dazzleProjection\":[" + dazzle + "]");
        playerFixture(file, withProjection);
        ReplayLibrary.validate(file);
        require(
            ReplayLibrary.prepare(file, false).capabilities.contains("dazzle:1"),
            "record Dazzle projection layer");
        for (String bad :
            List.of(
                dazzle.replace("22,23,0", "22,22,0"),
                dazzle.replace("22,23,0", "22,23,3"),
                dazzle.replace("15000,15", "15000,16"),
                dazzle.replace("[100,12000", "[101,12000"),
                dazzle.replace("100,500", "100,125502"))) {
          playerFixture(file, withProjection.replace(dazzle, bad));
          try {
            ReplayLibrary.validate(file);
            throw new AssertionError("accepted invalid Dazzle phase " + bad);
          } catch (IOException expected) {
          }
        }
      }

    } finally {
      removeDirectory(dir);
    }
  }
}
