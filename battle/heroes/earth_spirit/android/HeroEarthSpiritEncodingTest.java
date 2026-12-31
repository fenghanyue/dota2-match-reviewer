package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.LibraryFixtures.*;

import java.io.*;
import java.nio.file.Files;
import java.util.*;

final class HeroEarthSpiritEncodingTest {
  static void check() throws Exception {
    File dir = Files.createTempDirectory("library-earth_spirit").toFile(),
        file = new File(dir, "incoming");
    try {
      String esCast = "[100,0,0,-1,15,21,31,0,10,1,1,5,12,0,0,10]";
      String esStateSelfMag = "[100,500,0,0,0,21,91,6000,15,15,2,[]]";
      String esStateStonePet = "[100,500,2,-1,0,88,92,2400,15,15,4,[100,12000,13000,15]]";
      String esFlowRoll =
          "[100,900,0,0,0,21,700,760,1,15,12600,13400,12300,13200,[100,12000,13000,15,900,12500,13350,15]]";
      String esFlowStone =
          "[100,600,0,1,0,88,0,0,0,15,12000,13000,12800,13600,[100,12000,13000,15,600,12800,13600,15]]";
      String esBattle =
          ",\"battle\":{\"version\":1,\"names\":[\"earth_spirit_rolling_boulder\"],\"casts\":["
              + esCast
              + "],\"regions\":[],\"flights\":[],"
              + "\"channels\":[],\"moves\":[],\"links\":[],\"hits\":[],\"globals\":[],\"life\":[[0,1],[0,1]],"
              + "\"paths\":[[],[]],\"earthSpiritStates\":["
              + esStateSelfMag
              + ","
              + esStateStonePet
              + "],\"earthSpiritFlows\":["
              + esFlowRoll
              + ","
              + esFlowStone
              + "]}";
      playerFixture(file, esBattle);
      ReplayLibrary.validate(file);
      require(
          ReplayLibrary.prepare(file, false).capabilities.contains("earthSpirit:1"),
          "record native Earth Spirit capability");
      for (String bad :
          List.of(
              esBattle.replace(esStateSelfMag, esStateSelfMag.replace(",2,[]", ",0,[]")),
              esBattle.replace(esStateSelfMag, esStateSelfMag.replace("500,0,0", "500,4,0")),
              esBattle.replace(
                  esStateStonePet, esStateStonePet.replace("[100,12000,13000,15]", "[]")),
              esBattle.replace(esStateStonePet, esStateStonePet.replace("13000,15", "13000,16")),
              esBattle.replace(
                  esStateStonePet, esStateStonePet.replace("[100,12000", "[500,12000")),
              esBattle.replace(esFlowRoll, esFlowRoll.replace("700,760", "950,760")),
              esBattle.replace(esFlowRoll, esFlowRoll.replace("700,760", "700,-1")),
              esBattle.replace(esFlowRoll, esFlowRoll.replace("100,900", "100,125502")),
              esBattle.replace(esFlowStone, esFlowStone.replace("0,0,0,15", "50,0,0,15")),
              esBattle.replace(esFlowStone, esFlowStone.replace(",600,12800", ",100,12800")),
              esBattle.replace(esFlowStone, esFlowStone.replace("0,1,0,88", "1,1,0,88")))) {
        playerFixture(file, bad);
        try {
          ReplayLibrary.validate(file);
          throw new AssertionError("accepted invalid Earth Spirit payload");
        } catch (IOException expected) {
        }
      }

    } finally {
      removeDirectory(dir);
    }
  }
}
