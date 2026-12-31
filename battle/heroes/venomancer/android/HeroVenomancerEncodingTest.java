package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.LibraryFixtures.*;

import java.io.*;
import java.nio.file.Files;
import java.util.*;

final class HeroVenomancerEncodingTest {
  static void check() throws Exception {
    File dir = Files.createTempDirectory("library-venomancer").toFile(),
        file = new File(dir, "incoming");
    try {
      String venomState = "[100,500,0,1,0,22,91,4000,15,13,1,[100,12000,13000,15],88]";
      String wardLife = "[0,400,-1,0,32,11200,12200,0,13,0,[200,11200,12200,15]]";
      String states =
          ",\"battle\":{\"version\":1,\"names\":[],\"casts\":[],\"regions\":[],\"flights\":[],"
              + "\"channels\":[],\"moves\":[],\"links\":[],\"hits\":[],\"globals\":[],\"life\":[[0,1],[0,1]],"
              + "\"paths\":[[],[]],\"venomancerStates\":["
              + venomState
              + "]}";
      String venomBattle =
          states.replace("\"hits\":[]", "\"hits\":[],\"plagueWards\":[" + wardLife + "]");
      playerFixture(file, venomBattle);
      ReplayLibrary.validate(file);
      require(
          ReplayLibrary.prepare(file, false).capabilities.contains("venomancer:1"),
          "record plague carriers");
      for (String bad :
          List.of(
              venomBattle.replace("15],88", "15],0"),
              venomBattle.replace("500,0,1", "500,4,1"),
              venomBattle.replace("400,-1,0", "400,0,0"),
              venomBattle.replace("12200,15", "12200,16"),
              venomBattle.replace("200,11200", "400,11200"),
              venomBattle.replace("0,400,-1", "0,125502,-1"))) {
        playerFixture(file, bad);
        try {
          ReplayLibrary.validate(file);
          throw new AssertionError("accepted invalid plague interval");
        } catch (IOException expected) {
        }
      }

    } finally {
      removeDirectory(dir);
    }
  }
}
