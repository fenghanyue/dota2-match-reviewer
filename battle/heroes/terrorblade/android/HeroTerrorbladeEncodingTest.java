package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.LibraryFixtures.*;

import java.io.*;
import java.nio.file.Files;
import java.util.*;

final class HeroTerrorbladeEncodingTest {
  static void check() throws Exception {
    File dir = Files.createTempDirectory("library-terrorblade").toFile(),
        file = new File(dir, "incoming");
    try {
      String versioned = frameStream(file);

      String body = "[110,0,41,0,15,15,20,21,22,23,24,25,26,27]";
      String good =
          versioned
              .replace(
                  "\"names\":[],\"casts\":[]",
                  "\"names\":[\"terrorblade_sunder\"],\"casts\":[[100,0,0,-1,15,21,31,0,10,1,1,5,12,0,0,10]]")
              .replace("\"hits\":[]", "\"hits\":[],\"sunders\":[" + body + "]");
      Files.writeString(file.toPath(), good);
      ReplayLibrary.validate(file);
      require(
          ReplayLibrary.prepare(file, false).capabilities.contains("sunders:1"), "record Sunder");
      for (String wrong :
          List.of(
              body.replace("110,0,41", "110,1,41"),
              body.replace("41,0", "0,0"),
              body.replace("15,15", "15,16"),
              body.replace(",26,27", ",26"))) {
        Files.writeString(file.toPath(), good.replace(body, wrong));
        try {
          ReplayLibrary.validate(file);
          throw new AssertionError("accepted invalid Sunder evidence");
        } catch (IOException expected) {
        }
      }

    } finally {
      removeDirectory(dir);
    }
  }
}
