package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.LibraryFixtures.*;

import java.io.*;
import java.nio.file.Files;
import java.util.*;

final class HeroLargoEncodingTest {
  static void check() throws Exception {
    File dir = Files.createTempDirectory("library-largo").toFile(),
        file = new File(dir, "incoming");
    try {
      String versioned = frameStream(file);
      String rune =
          "[100,433,0,811,12000,13000,0,1200,15,11,100,[100,12400,13000,15],[],0,100,0,12400,13000,100,-1,0,0,100,0,-1,1,1]";
      String lick =
          versioned
              .replace("\"names\":[]", "\"names\":[\"largo_catchy_lick\",\"dota_item_rune\"]")
              .replace(
                  "\"casts\":[]",
                  "\"casts\":[[100,0,0,-1,15,401,502,811,28,1,0,26,0,12000,13000,26]]")
              .replace("\"regions\":[]", "\"regions\":[" + rune + "]");
      Files.writeString(file.toPath(), lick);
      ReplayLibrary.validate(file);
      for (String bad :
          List.of(
              lick.replace("dota_item_rune", "npc_dota_creep"),
              lick.replace("-1,1,1]", "-1,1,1.5]"),
              lick.replace("-1,1,1]", "-1,1,256]"))) {
        Files.writeString(file.toPath(), bad);
        try {
          ReplayLibrary.validate(file);
          throw new AssertionError("accepted invalid rune region");
        } catch (IOException expected) {
        }
      }

    } finally {
      removeDirectory(dir);
    }
  }
}
