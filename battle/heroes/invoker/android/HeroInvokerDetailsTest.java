package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.LibraryFixtures.*;

import java.io.*;
import java.nio.file.Files;
import java.util.List;

final class HeroInvokerDetailsTest {
  static void check() throws Exception {
    File dir = Files.createTempDirectory("library-invoker-detail").toFile();
    File file = new File(dir, "incoming");
    try {
      String base = Files.readString(playerFixture(file, "").toPath());
      for (String selected : List.of("invoker", "npc_dota_hero_invoker")) {
        String states =
            "\"aghChanges\":[[],[[0,\"exort\",null],[3,\"active\",\"quas\"],[7,null,\"none\"]]],"
                + "\"aghanimUpgrades\":[[null,null],[\"wex\",\"quas\"]],";
        String early =
            "{" + states + base.substring(1).replace("\"invoker\"", "\"" + selected + "\"");
        Files.writeString(file.toPath(), early);
        ReplayLibrary.validate(file);
        var saved = ReplayLibrary.prepare(file, false).capabilities;
        for (String tag :
            List.of(
                "aghChanges:1:1",
                "aghChanges:1:2",
                "aghChanges:1:4",
                "aghChanges:1:8",
                "aghanim:1:0",
                "aghanim:1:1",
                "aghanim:1:0:active",
                "aghanim:1:1:active",
                "aghanim:1:0:orb",
                "aghanim:1:1:orb")) require(saved.contains(tag), "missing precise upgrade " + tag);
        String foreign = early.replace("\"" + selected + "\"", "\"someone_else\"");
        for (String bad :
            List.of(
                foreign,
                early.replace("\"exort\"", "\"unknown\""),
                foreign.replace("\"wex\",\"quas\"", "\"none\",\"active\""))) {
          try {
            Files.writeString(file.toPath(), bad);
            ReplayLibrary.validate(file);
            ReplayLibrary.prepare(file, false);
            throw new AssertionError("Unrecognised state or missing Invoker accepted");
          } catch (IOException expected) {
          }
        }
      }
    } finally {
      removeDirectory(dir);
    }
  }
}
