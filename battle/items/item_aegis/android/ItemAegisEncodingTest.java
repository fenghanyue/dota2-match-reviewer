package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.LibraryFixtures.*;

import java.io.*;
import java.nio.file.Files;
import java.util.*;

final class ItemAegisEncodingTest {
  static void check() throws Exception {
    File dir = Files.createTempDirectory("library-item_aegis").toFile(),
        file = new File(dir, "incoming");
    try {
      LibraryFixtures store = new LibraryFixtures();
      ReplayLibrary lib = new ReplayLibrary(dir, store.prefs());
      String first = Long.toString(76561197960265728L + 1),
          second = Long.toString(76561197960265728L + 2);
      String complete = ",\"steamIds\":[\"" + first + "\",\"" + second + "\"]";
      String tournament =
          ",\"teamTags\":[\"Team.A\",\"天辉-2\"],\"leagueId\":42,\"kda\":[[7,8,5],null]";
      File pending = file;
      String additions =
          ",\"playerNames\":[\"点 & <测试> 🎯\",null],\"permanentBuffs\":[[[\"moon_shard\",1]],[]],"
              + "\"objectives\":[[75,2.5,\"roshan\",0,2],[80,2.7,\"aegis\",1,\"pickup\"],[90,3,\"roshan\",0,2],"
              + "[600,20,\"barracks\",0,\"npc_dota_badguys_melee_rax_mid\"]]";
      String detail =
          complete
              + tournament
              + additions
              + ",\"purchases\":[[30,1,0,\"blink\"]],\"skillUpgrades\":[[60,2,1,\"hit\",1]],"
              + "\"extraDamage\":[[90,3,0,1]],\"support\":[[0,0,0,0,0]],\"killsByOpponent\":[[0,7],[8,0]]";
      publish(lib, playerFixture(pending, detail), true, null);
      lib.savePosition(A, 31);
      lib = new ReplayLibrary(dir, store.prefs());
      File stored = new File(dir, "replay-library/" + A + ".json");
      String original = Files.readString(stored.toPath());
      for (String reduced :
          List.of(
              detail.replace("[80,2.7,\"aegis\",1,\"pickup\"],", ""),
              detail.replace("pickup", "held"))) {
        require(!reduced.equals(detail), "changed downgrade fixture");
        publish(lib, playerFixture(pending, reduced), true, A);
        require(
            original.equals(Files.readString(stored.toPath())),
            "protect individual effects and objectives");
      }

      String battle =
          frameStream(file)
              .replace(
                  "\"globals\":[]", "\"globals\":[],\"shields\":[[100,2,0,312,12000,13000,15,3]]");
      Files.writeString(file.toPath(), battle);
      ReplayLibrary.validate(file);
      for (String wrong :
          List.of(
              battle.replace("100,2,0,312", "100.5,2,0,312"), battle.replace(",15,3]]", ",15]]"))) {
        Files.writeString(file.toPath(), wrong);
        try {
          ReplayLibrary.validate(file);
          throw new AssertionError("accepted invalid shield record");
        } catch (IOException expected) {
        }
      }

    } finally {
      removeDirectory(dir);
    }
  }
}
