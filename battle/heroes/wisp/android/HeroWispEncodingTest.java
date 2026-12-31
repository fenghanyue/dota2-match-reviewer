package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.LibraryFixtures.*;

import java.io.*;
import java.nio.file.Files;
import java.util.*;

final class HeroWispEncodingTest {
  static void check() throws Exception {
    File dir = Files.createTempDirectory("library-wisp").toFile(), file = new File(dir, "incoming");
    try {
      LibraryFixtures store = new LibraryFixtures();
      ReplayLibrary lib = new ReplayLibrary(dir, store.prefs());
      String mapped = mappedStream(file);
      String connection = "[100,500,0,321,-1,202,203,44,1054,0]";
      String tether =
          mapped.replace(
              "\"names\":[],\"casts\":[]",
              "\"names\":[\"wisp_tether\"],\"casts\":[[100,0,0,-1,15,66,77,321,44,1,0,6,0,12000,13000,42]],"
                  + "\"connections\":["
                  + connection
                  + "]");
      Files.writeString(file.toPath(), tether);
      ReplayLibrary.validate(file);
      for (String bad :
          List.of(
              connection.replace("500", "100"),
              connection.replace(",0,321", ",1,321"),
              connection.replace("-1", "1"),
              connection.replace("321", "16777215"),
              connection.replace("44", "1.5"),
              connection.replace(",202,203,", ",0,0,"),
              connection.replace(",0]", ",2]"),
              connection.replace(",1054,0]", ",0]"))) {
        Files.writeString(file.toPath(), tether.replace(connection, bad));
        try {
          publish(lib, file, true, A);
          throw new AssertionError("accepted invalid connection " + bad);
        } catch (IOException expected) {
        }
      }

      String interval = "[100,200,0,321,0,[100,200],[100,12000,13000,15]]";
      String spirits = "[100,300,0,21,1,[100,150,750,200,700,0]]";
      String relocation = "[100,900,0,0,0,-1,12000,13000,12000,13500,15,0,800,10,0,0,0,0]";
      String io =
          tether.replace(
              "\"hits\":[]",
              "\"hits\":[],\"ioTethers\":["
                  + interval
                  + "],\"ioSpirits\":["
                  + spirits
                  + "],\"relocates\":["
                  + relocation
                  + "]");
      Files.writeString(file.toPath(), io);
      ReplayLibrary.validate(file);
      for (String wrong :
          List.of(
              io.replace(interval, interval.replace("100,200,0", "100,200,2")),
              io.replace(interval, interval.replace("[100,200]", "[99,201]")),
              io.replace(spirits, spirits.replace("150,750", "149,750")),
              io.replace(spirits, spirits.replace("200,700", "100,700")),
              io.replace(relocation, relocation.replace("800,10", "0,10")),
              io.replace(relocation, relocation.replace("0,-1,12000", "0,0,12000")))) {
        Files.writeString(file.toPath(), wrong);
        try {
          ReplayLibrary.validate(file);
          throw new AssertionError("accepted invalid Io stream");
        } catch (IOException expected) {
        }
      }

    } finally {
      removeDirectory(dir);
    }
  }
}
