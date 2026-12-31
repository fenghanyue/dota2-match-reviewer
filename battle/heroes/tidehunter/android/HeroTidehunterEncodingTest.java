package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.LibraryFixtures.*;

import java.io.*;
import java.nio.file.Files;
import java.util.*;

final class HeroTidehunterEncodingTest {
  static void check() throws Exception {
    File dir = Files.createTempDirectory("library-tidehunter").toFile(),
        file = new File(dir, "incoming");
    try {
      String mapped = mappedStream(file);
      String marks = "[100,400,0,0]";
      String swap = "[149,300,0,0,12000,13000,12100,13200]";
      String monkey =
          mapped.replace(
              "\"names\":[],\"casts\":[]",
              "\"names\":[\"monkey_king_transfiguration\"],\"casts\":[[100,0,0,-1,15,66,77,0,44,1,0,6,0,12000,13000,42]],"
                  + "\"heroMarks\":["
                  + marks
                  + "],\"swaps\":["
                  + swap
                  + "]");
      String gaze = "[100,450,0,0,0,22,22,15,1,350,15,15,1200,[]]";
      String clone = "[120,280,2,0,0,23,22,16,1,160,15,15,0,[120,12000,13000,15]]";
      String medusa =
          monkey.replace(
              "\"names\":[\"monkey_king_transfiguration\"]",
              "\"names\":[\"monkey_king_transfiguration\",\"medusa_stone_gaze\"],\"medusaGaze\":["
                  + gaze
                  + ","
                  + clone
                  + "]");
      String anchor =
          "[100,500,-1,0,1,22,12000,13000,10000,15,15,[100,12000,13000,15,16,300,12040,13050,15,12]]";
      String twoPlayers =
          medusa
              .replace("\"heroNames\":[\"bex\"]", "\"heroNames\":[\"tidehunter\",\"weaver\"]")
              .replace("\"teams\":[2]", "\"teams\":[2,3]")
              .replace("[[2,3]],[]", "[[2,3],[4,5]],[]")
              .replace("[[-1,6]],[]", "[[-1,6],[0]],[]")
              .replace("[0],[]", "[0,0],[]")
              .replace("\"life\":[[0,1]]", "\"life\":[[0,1],[0,1]]")
              .replace(
                  "\"paths\":[[-1,2,3,100,4,0]]", "\"paths\":[[-1,2,3,100,4,0],[-1,4,5,100,0,0]]");
      String tide =
          twoPlayers.replace("\"hits\":[]", "\"tideAnchors\":[" + anchor + "],\"hits\":[]");
      Files.writeString(file.toPath(), tide);
      ReplayLibrary.validate(file);
      require(
          ReplayLibrary.prepare(file, false).capabilities.contains("tidehunterAnchor:1"),
          "record Tidehunter anchor layer");
      for (String bad :
          List.of(
              anchor.replace("100,500", "100,100"),
              anchor.replace("100,500", "100,10000000"),
              anchor.replace("-1,0,1", "9,0,1"),
              anchor.replace("-1,0,1", "-1,0,0"),
              anchor.replace(",22,", ",16777215,"),
              anchor.replace("[100,12000", "[120,12000"),
              anchor.replace(",15,16,", ",15,17,"),
              anchor.replace(",15,12]", ",15,0]"),
              anchor.replace("300,12040", "500,12040"),
              anchor.replace("15,12]", "15]"))) {
        Files.writeString(file.toPath(), tide.replace(anchor, bad));
        try {
          ReplayLibrary.validate(file);
          throw new AssertionError("accepted invalid Tidehunter anchor " + bad);
        } catch (IOException expected) {
        }
      }

    } finally {
      removeDirectory(dir);
    }
  }
}
