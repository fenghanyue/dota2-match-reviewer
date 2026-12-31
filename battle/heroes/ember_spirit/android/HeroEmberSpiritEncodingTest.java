package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.LibraryFixtures.*;

import java.io.*;
import java.nio.file.Files;
import java.util.*;

final class HeroEmberSpiritEncodingTest {
  static void check() throws Exception {
    File dir = Files.createTempDirectory("library-ember_spirit").toFile(),
        file = new File(dir, "incoming");
    try {
      String versioned = frameStream(file);

      String body = "[100,400,0,19,99,34,2,1,[100,13000,10000,15,200,12222,13333,10]]";
      String good = versioned.replace("\"hits\":[]", "\"hits\":[],\"remnants\":[" + body + "]");
      Files.writeString(file.toPath(), good);
      ReplayLibrary.validate(file);
      for (String invalid :
          List.of(
              body.replace("34,2,1", "34,3,1"),
              body.replace("[100,13000", "[101,13000"),
              body.replace("13333,10", "13333,16"),
              body.replace("100,400", "100,128302"))) {
        Files.writeString(file.toPath(), good.replace(body, invalid));
        try {
          ReplayLibrary.validate(file);
          throw new AssertionError("accepted invalid remnant");
        } catch (IOException expected) {
        }
      }

    } finally {
      removeDirectory(dir);
    }
  }
}
