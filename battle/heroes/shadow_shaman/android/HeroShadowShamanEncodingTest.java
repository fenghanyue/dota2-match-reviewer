package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.LibraryFixtures.*;

import java.io.*;
import java.nio.file.Files;
import java.util.*;

final class HeroShadowShamanEncodingTest {
  static void check() throws Exception {
    File dir = Files.createTempDirectory("library-shadow_shaman").toFile(),
        file = new File(dir, "incoming");
    try {
      String mapped = mappedStream(file);
      String path = "[100,12000,13000,15,300,12001,13000,12]";
      String shackles =
          mapped
              .replace(
                  "\"names\":[],\"casts\":[]",
                  "\"names\":[\"shadow_shaman_shackles\"],\"casts\":[[100,0,0,-1,15,66,77,321,44,1,0,6,0,12000,13000,42]]")
              .replace(
                  "\"channels\":[]",
                  "\"channels\":[[100,500,0,2400,77,0,0,0,44,321," + path + "]]");
      for (String good : List.of(shackles, shackles.replace(path, "[]"))) {
        Files.writeString(file.toPath(), good);
        ReplayLibrary.validate(file);
      }
      for (String bad :
          List.of(
              "[100,12000,13000]",
              "[100,12000,13000,16]",
              "[100,-1,13000,15]",
              "[100,1,1,15,90,1,1,15]",
              "[100,1,1,[]]",
              "[],42")) {
        Files.writeString(file.toPath(), shackles.replace(path, bad));
        try {
          ReplayLibrary.validate(file);
          throw new AssertionError("accepted invalid Shackles track " + bad);
        } catch (IOException expected) {
        }
      }

    } finally {
      removeDirectory(dir);
    }
  }
}
