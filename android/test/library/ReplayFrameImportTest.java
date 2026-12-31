package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.LibraryFixtures.*;

import java.io.*;
import java.nio.file.Files;
import java.util.*;

final class ReplayFrameImportTest {
  static void replayEncoding() throws Exception {
    LibraryFixtures store = new LibraryFixtures();
    File dir = Files.createTempDirectory("library-encoding").toFile();
    File file = new File(dir, "incoming");
    try {
      ReplayLibrary lib = new ReplayLibrary(dir, store.prefs());
      String legacy = Files.readString(fixture(file, A, true, 4).toPath());
      publish(lib, file, false, null);
      lib.savePosition(A, 40);
      String extended =
          legacy
              .replace("1,4", "1,9")
              .replace("[[2,3]]]]", "[[2,3]],[]],[2,0.1,[[-1,6]],[]],[3,0.2,[0],[]]]");
      String versioned =
          extended.substring(0, extended.length() - 1)
              + ",\"frameDeltas\":1,\"battle\":{\"version\":1,\"names\":[],\"casts\":[],"
              + "\"regions\":[],\"flights\":[],\"channels\":[],\"moves\":[],\"links\":[],\"hits\":[],"
              + "\"globals\":[],\"life\":[[0,1]],\"paths\":[[-1,2,3,100,4,0]]}}";
      for (int map = 7053; map <= 7057; map++) {
        Files.writeString(file.toPath(), versioned.replace("7053", "" + map));
        ReplayLibrary.validate(file);
        ReplayLibrary.Entry entry = ReplayLibrary.prepare(file, false);
        require(
            entry.capabilities.contains("map:dota_v" + map)
                && entry.capabilities.contains("battle:1"),
            "build and battle capability");
      }
      Files.writeString(file.toPath(), versioned);
      publish(lib, file, false, null);
      require(
          score(lib, A) == 9 && card(lib, A).getDouble("resume") == 40,
          "new battle data upgrades legacy and preserves resume");
      String lane = "[321,0,0,2,1001,0,100,200,100,-300,200,-10,80]";
      String mapped =
          versioned.substring(0, versioned.length() - 1)
              + ",\"creeps\":{\"version\":1,\"tracks\":["
              + lane
              + "],\"names\":[\"npc_dota_creep_goodguys_melee\"]}}";
      Files.writeString(file.toPath(), mapped);
      ReplayLibrary.validate(file);
      require(
          ReplayLibrary.prepare(file, false).capabilities.contains("creeps:1"),
          "record public unit tracks");
      publish(lib, file, false, null);
      Files.writeString(file.toPath(), versioned);
      publish(lib, file, true, A);
      File stored = new File(dir, "replay-library/" + A + ".json");
      require(Files.readString(stored.toPath()).equals(mapped), "keep creep data across downgrade");
      for (String bad :
          List.of(
              mapped.replace("\"creeps\":{\"version\":1", "\"creeps\":{\"version\":2"),
              mapped.replace(lane, lane + "," + lane),
              mapped.replace(lane, "[]"),
              mapped.replace("321,0,0,2", "321,1,0,2"),
              mapped.replace("321,0,0,2", "321,0,4,2"),
              mapped.replace("1001,0,100", "128302,0,100"),
              mapped.replace("1001,0,100", "300,0,100"),
              mapped.replace("-300,200", "0,200"),
              mapped.replace("-300,200", "-2147483648,200"),
              mapped.replace("-300,200", "-300,32767"),
              mapped.replace("-10,80]", "-10,0]"),
              mapped.replace("-10,80]", "-10]"),
              mapped.replace("npc_dota_creep_goodguys_melee", "<bad>"))) {
        Files.writeString(file.toPath(), bad);
        try {
          publish(lib, file, true, A);
          throw new AssertionError("accepted malformed public units");
        } catch (IOException expected) {
        }
      }
      require(
          Files.readString(stored.toPath()).equals(mapped)
              && card(lib, A).getDouble("resume") == 40,
          "failed public unit import preserves existing data and resume");
      for (String bad :
          List.of(
              versioned.replace("frameDeltas\":1", "frameDeltas\":2"),
              versioned.replace("\"frameDeltas\":1,", ""),
              versioned.replace("[-1,6]", "[-4,6]"),
              versioned.replace("[-1,6]", "[-3,6]"),
              versioned.replace("[[2,3]]", "[0]"),
              versioned.replace("version\":1", "version\":3"),
              versioned.replace("\"hits\":[],", ""),
              versioned.replace("\"casts\":[]", "\"casts\":[[1]]"),
              versioned.replace("\"links\":[]", "\"links\":[[1,0,99,0,0,1,2,3,4]]"),
              versioned.replace("\"names\":[]", "\"names\":[\"<bad>\"]"),
              versioned.replace("[[0,1]]", "[[0,1,3]]"),
              versioned.replace("[[0,1]]", "[[0,1],[]]"),
              versioned.replace("100,4,0", "100,40000,0"),
              versioned.replace("\"moves\":[]", "\"moves\":[[0,0,0,0,1,1,3,2,15]]"))) {
        Files.writeString(file.toPath(), bad);
        try {
          publish(lib, file, true, A);
          throw new AssertionError("accepted malformed battle or delta");
        } catch (IOException expected) {
        }
      }
      Files.writeString(file.toPath(), legacy);
      publish(lib, file, true, A);
      require(
          score(lib, A) == 9 && card(lib, A).getDouble("resume") == 40,
          "bad or poorer replacement protected");
      System.out.println(
          "PASS battle capability, packed frames, malformed streams, downgrade and resume"
              + " protection");
    } finally {
      try (java.util.stream.Stream<java.nio.file.Path> files = Files.walk(dir.toPath())) {
        files.sorted(Comparator.reverseOrder()).forEach(path -> path.toFile().delete());
      }
      store.preferences.clear();
    }
  }
}
