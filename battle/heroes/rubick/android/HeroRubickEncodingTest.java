package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.LibraryFixtures.*;

import java.io.*;
import java.nio.file.Files;
import java.util.*;

final class HeroRubickEncodingTest {
  static void check() throws Exception {
    File dir = Files.createTempDirectory("library-rubick").toFile(),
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
        String stolen = "[370,0,1,43,15,1073741827]",
            bolt = "[600,1,22,39,0,-1,12000,13000,12100,13200,15,13]";
        String rubick =
            base.replace(
                    "\"names\":[]",
                    "\"names\":[\"rubick_spell_steal\",\"lion_impale\",\"rubick_fade_bolt\"]")
                .replace(
                    "\"casts\":[]",
                    "\"casts\":[[50,0,0,1,15,22,12,33,1,1,0,6,0,12000,13000,0],[600,2,0,-1,15,22,13,39,2,1,0,6,0,12000,13000,0]]")
                .replace(
                    "\"hits\":[]",
                    "\"hits\":[],\"spellSteals\":[" + stolen + "],\"fadeBolts\":[" + bolt + "]");
        playerFixture(file, rubick);
        ReplayLibrary.validate(file);
        require(
            ReplayLibrary.prepare(file, false).capabilities.contains("rubick:1"),
            "record Rubick events");
        for (String bad :
            List.of(
                rubick.replace("370,0,1,43", "370,2,1,43"),
                rubick.replace("370,0,1,43", "370,0,3,43"),
                rubick.replace("22,39,0,-1", "22,39,0,2"),
                rubick.replace("22,39,0,-1", "22,22,0,-1"),
                rubick.replace("13200,15,13", "13200,16,13"),
                rubick.replace("13200,15,13", "13200,15"))) {
          playerFixture(file, bad);
          try {
            ReplayLibrary.validate(file);
            throw new AssertionError("accepted invalid Rubick event");
          } catch (IOException expected) {
          }
        }
      }

    } finally {
      removeDirectory(dir);
    }
  }
}
