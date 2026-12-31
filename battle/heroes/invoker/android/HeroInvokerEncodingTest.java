package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.LibraryFixtures.*;

import java.io.*;
import java.nio.file.Files;
import java.util.*;
import org.json.JSONObject;

final class HeroInvokerEncodingTest {
  static void check() throws Exception {
    File dir = Files.createTempDirectory("library-invoker").toFile(),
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
      for (String invalid :
          List.of(
              ",\"aghanimUpgrades\":[[\"wex\",null],[null,null]]",
              ",\"aghChanges\":[[[1,\"wex\",null]],[]]")) {
        try {
          publish(lib, playerFixture(pending, invalid), true, A);
          throw new AssertionError("accepted invalid player metadata");
        } catch (IOException expected) {
        }
      }
      String prefix = detail + ",\"aghanimUpgrades\":[[\"active\",\"none\"],";
      String generic = prefix + "[\"active\",null]]";
      publish(lib, playerFixture(pending, generic), true, null);
      require(
          Files.readString(stored.toPath()).contains(generic),
          "new upgrade data replaces legacy data");
      String orbs = prefix + "[\"exort\",\"wex\"]]";
      publish(lib, playerFixture(pending, orbs), true, null);
      String precise = Files.readString(stored.toPath());
      require(precise.contains(orbs), "identify each Invoker upgrade separately");
      lib = new ReplayLibrary(dir, store.prefs());
      for (String reduced :
          List.of(
              detail,
              generic,
              prefix + "[\"active\",\"wex\"]]",
              prefix + "[\"exort\",\"active\"]]",
              prefix + "[null,\"wex\"]]",
              orbs.replace("\"active\"", "\"none\""))) {
        publish(lib, playerFixture(pending, reduced), true, A);
        require(
            precise.equals(Files.readString(stored.toPath())), "keep known upgrades after restart");
      }
      String corrected = prefix + "[\"quas\",\"wex\"]]";
      publish(lib, playerFixture(pending, corrected), true, A);
      require(
          Files.readString(stored.toPath()).contains(corrected),
          "allow a more accurate orb assignment");
      require(
          card(lib, A).getDouble("resume") == 31 && !card(lib, A).has("aghanimUpgrades"),
          "retain resume and compact card");
      String replayTracks =
          corrected
              + ",\"aghChanges\":[[[0,\"none\",null]],[[2,\"quas\",\"wex\"]]]"
              + ",\"ultChanges\":[[[0,null],[30,\"ready\"]],[[2,\"mana\"],[12,\"cooldown\"]]]";
      publish(lib, playerFixture(pending, replayTracks), true, null);
      require(
          Files.readString(stored.toPath()).contains(replayTracks),
          "upgrade cached replay with time-based changes");
      lib = new ReplayLibrary(dir, store.prefs());
      publish(lib, playerFixture(pending, corrected), true, A);
      require(
          Files.readString(stored.toPath()).contains(replayTracks),
          "keep timelines when importing old JSON");
      require(
          card(lib, A).getDouble("resume") == 31 && !card(lib, A).has("aghChanges"),
          "retain resume without indexing full tracks");
      require(
          new JSONObject((String) store.preferences.get("meta:" + A)).getInt("nativeRevision") >= 5,
          "native revision upgraded");

    } finally {
      removeDirectory(dir);
    }
  }
}
