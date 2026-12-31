package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.LibraryFixtures.*;

import java.io.*;
import java.nio.file.Files;
import java.util.*;

final class HeroSilencerEncodingTest {
  static void check() throws Exception {
    File dir = Files.createTempDirectory("library-silencer").toFile(),
        file = new File(dir, "incoming");
    try {
      String silencerState = "[100,500,1,1,0,22,91,3000,15,13,1,[100,12000,13000,15]]";
      String silencerBattle =
          ",\"battle\":{\"version\":1,\"names\":[],\"casts\":[],\"regions\":[],\"flights\":[],"
              + "\"channels\":[],\"moves\":[],\"links\":[],\"hits\":[],\"globals\":[],\"life\":[[0,1],[0,1]],"
              + "\"paths\":[[],[]],\"silencerStates\":["
              + silencerState
              + "]}";
      playerFixture(file, silencerBattle);
      ReplayLibrary.validate(file);
      require(
          ReplayLibrary.prepare(file, false).capabilities.contains("silencer:1"),
          "record native Silencer intervals");
      for (String bad :
          List.of(
              silencerState.replace("500,1,1", "500,4,1"),
              silencerState.replace("500,1,1", "500,1,2"),
              silencerState.replace("13000,15", "13000,16"),
              silencerState.replace("[100,12000", "[500,12000"),
              silencerState.replace("13,1,[", "13,0,["),
              silencerState.replace("100,500", "100,125502"))) {
        playerFixture(file, silencerBattle.replace(silencerState, bad));
        try {
          ReplayLibrary.validate(file);
          throw new AssertionError("accepted invalid Silencer interval " + bad);
        } catch (IOException expected) {
        }
      }

    } finally {
      removeDirectory(dir);
    }
  }
}
