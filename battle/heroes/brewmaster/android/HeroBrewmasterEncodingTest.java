package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.LibraryFixtures.*;

import java.io.*;
import java.nio.file.Files;
import java.util.*;

final class HeroBrewmasterEncodingTest {
  static void check() throws Exception {
    File dir = Files.createTempDirectory("library-brewmaster").toFile(),
        file = new File(dir, "incoming");
    try {
      String brewState = "[100,500,1,1,0,22,91,3000,15,13,1,[100,12000,13000,15]]";
      String brewBattle =
          ",\"battle\":{\"version\":1,\"names\":[],\"casts\":[],\"regions\":[],\"flights\":[],"
              + "\"channels\":[],\"moves\":[],\"links\":[],\"hits\":[],\"globals\":[],\"life\":[[0,1],[0,1]],"
              + "\"paths\":[[],[]],\"brewStates\":["
              + brewState
              + "]}";
      playerFixture(file, brewBattle);
      ReplayLibrary.validate(file);
      require(
          ReplayLibrary.prepare(file, false).capabilities.contains("brewStates:1"),
          "record Cinder Brew intervals");
      playerFixture(file, brewBattle.replace("500,1,1", "500,3,1"));
      try {
        ReplayLibrary.validate(file);
        throw new AssertionError("accepted invalid brew phase");
      } catch (IOException expected) {
      }

      String split = "[100,500,0,23,0,[100,90,150,30]]",
          pull = "[100,500,0,23,24,0,100,100,400,400,15,[100,100,100,15,400,400,13]]";
      String active =
          brewBattle
              .replace(
                  "\"names\":[],\"casts\":[]",
                  "\"names\":[\"brewmaster_primal_split\"],\"casts\":[[100,0,0,-1,15,21,31,0,10,1,1,5,12,0,0,10]]")
              .replace(
                  "\"hits\":[]",
                  "\"hits\":[],\"brewSpirits\":[" + split + "],\"brewPulls\":[" + pull + "]");
      playerFixture(file, active);
      ReplayLibrary.validate(file);
      require(
          ReplayLibrary.prepare(file, false).capabilities.contains("brewSpirits:1"),
          "record split units");
      for (String malformed :
          List.of(
              active.replace(split, split.replace("100,90", "101,90")),
              active.replace(split, split.replace("150,30", "150,0")),
              active.replace(pull, pull.replace("23,24", "23,23")),
              active.replace(pull, pull.replace("400,400,13", "400,400,16")))) {
        playerFixture(file, malformed);
        try {
          ReplayLibrary.validate(file);
          throw new AssertionError("accepted invalid split unit");
        } catch (IOException expected) {
        }
      }

    } finally {
      removeDirectory(dir);
    }
  }
}
