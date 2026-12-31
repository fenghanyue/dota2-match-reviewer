package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.LibraryFixtures.*;

import java.io.*;
import java.nio.file.Files;
import java.util.*;

final class HeroLionEncodingTest {
  static void check() throws Exception {
    File dir = Files.createTempDirectory("library-lion").toFile(), file = new File(dir, "incoming");
    try {
      String mapped = mappedStream(file);
      String connection = "[100,500,0,321,-1,202,203,44,1054,0]";
      String tether =
          mapped.replace(
              "\"names\":[],\"casts\":[]",
              "\"names\":[\"wisp_tether\"],\"casts\":[[100,0,0,-1,15,66,77,321,44,1,0,6,0,12000,13000,42]],"
                  + "\"connections\":["
                  + connection
                  + "]");
      String drain =
          tether
              .replace("wisp_tether", "lion_mana_drain")
              .replace(connection, "[100,500,0,321,-1,0,203,44,0,0]");
      Files.writeString(file.toPath(), drain);
      ReplayLibrary.validate(file);

    } finally {
      removeDirectory(dir);
    }
  }
}
