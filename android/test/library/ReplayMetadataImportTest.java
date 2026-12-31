package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.LibraryFixtures.*;

import java.io.*;
import java.nio.file.Files;
import java.util.*;
import org.json.JSONObject;

final class ReplayMetadataImportTest {
  static void playerMetadata() throws Exception {
    LibraryFixtures store = new LibraryFixtures();
    File dir = Files.createTempDirectory("library-players").toFile(),
        pending = new File(dir, "pending");
    String first = Long.toString(76561197960265728L + 1),
        second = Long.toString(76561197960265728L + 2);
    String partial = ",\"steamIds\":[\"" + first + "\",null]";
    String complete = ",\"steamIds\":[\"" + first + "\",\"" + second + "\"]";
    String tournament =
        ",\"teamTags\":[\"Team.A\",\"天辉-2\"],\"leagueId\":42,\"kda\":[[7,8,5],null]";
    try {
      ReplayLibrary lib = new ReplayLibrary(dir, store.prefs());
      publish(lib, playerFixture(pending, ""), true, null);
      lib.savePosition(A, 31);
      JSONObject old = card(lib, A);
      require(
          old.getJSONArray("steamIds").length() == 2 && old.getJSONArray("steamIds").isNull(0),
          "legacy accounts unknown");
      require(
          old.getJSONArray("teamTags").isNull(1) && old.isNull("leagueId"),
          "legacy tournament unknown");
      require(
          old.getJSONArray("kda").toString().equals("[[7,8,5],null]"), "derive complete KDA only");
      JSONObject cached = new JSONObject((String) store.preferences.get("meta:" + A));
      cached.put("nativeRevision", 3);
      cached.remove("indexVersion");
      for (String key : List.of("kda", "steamIds", "teamTags", "leagueId"))
        cached.getJSONObject("card").remove(key);
      store.preferences.put("meta:" + A, cached.toString());
      lib = new ReplayLibrary(dir, store.prefs());
      require(
          card(lib, A).getJSONArray("kda").toString().equals("[[7,8,5],null]"),
          "reindexed pre-upgrade card");
      require(
          card(lib, A).getLong("importedAt") == old.getLong("importedAt"), "keep import timestamp");
      publish(lib, playerFixture(pending, partial), false, null);
      require(card(lib, A).getJSONArray("steamIds").isNull(0), "migration keeps native protection");
      publish(lib, playerFixture(pending, partial), true, null);
      require(
          first.equals(card(lib, A).getJSONArray("steamIds").get(0)), "lossless string account");
      publish(lib, playerFixture(pending, complete + tournament), true, null);
      lib = new ReplayLibrary(dir, store.prefs());
      JSONObject current = card(lib, A);
      require(
          second.equals(current.getJSONArray("steamIds").get(1)),
          "second account added on reparse");
      require(
          current.getDouble("resume") == 31 && current.getInt("leagueId") == 42,
          "preserve position and league");
      require(
          "天辉-2".equals(current.getJSONArray("teamTags").getString(1)),
          "team tag survives restart");
      publish(lib, playerFixture(pending, partial + tournament), true, A);
      require(
          second.equals(card(lib, A).getJSONArray("steamIds").get(1)),
          "cannot lose a known account");
      publish(lib, playerFixture(pending, complete), true, A);
      require(card(lib, A).getInt("leagueId") == 42, "cannot lose tournament metadata");
      for (String invalid :
          List.of(
              ",\"aghanimUpgrades\":null",
              ",\"aghanimUpgrades\":[[null,null]]",
              ",\"aghanimUpgrades\":[null,[\"none\",\"active\"]]",
              ",\"aghanimUpgrades\":[[null,null],[\"none\"]]",
              ",\"aghanimUpgrades\":[[null,null],[null,null,null]]",
              ",\"aghanimUpgrades\":[[null,null],[1,\"active\"]]",
              ",\"aghanimUpgrades\":[[null,null],[\"other\",\"active\"]]",
              ",\"aghChanges\":[[],[[1,null,\"bad\"]]]",
              ",\"aghChanges\":[[]]",
              ",\"ultChanges\":[[[1,\"unknown\"]],[]]",
              ",\"ultChanges\":[[[5,\"ready\"],[4,null]],[]]",
              ",\"ultChanges\":[[[5,\"mana\",null]],[]]",
              ",\"playerNames\":[\"solo\"]",
              ",\"playerNames\":[7,null]",
              ",\"playerNames\":[\"a\\nb\",null]",
              ",\"playerNames\":[\"a\\u202eb\",null]",
              ",\"playerNames\":[\"a\\u200bb\",null]",
              ",\"playerNames\":[\"a\\u061cb\",null]",
              ",\"playerNames\":[\"a\\u2028b\",null]",
              ",\"playerNames\":[\"a\\ufeffb\",null]",
              ",\"playerNames\":[\"" + "x".repeat(129) + "\",null]",
              ",\"steamIds\":[" + first + ",null]",
              ",\"steamIds\":[\"" + first + "\",\"" + first + "\"]",
              ",\"steamIds\":[\"" + first + "\"]",
              ",\"steamIds\":[\"0\",null]",
              ",\"teamTags\":[\"<script>\",null]",
              ",\"teamTags\":[\"A\",\"B\",\"C\"]",
              ",\"leagueId\":-1",
              ",\"kda\":[[0,0,0],null]")) {
        try {
          publish(lib, playerFixture(pending, invalid), true, A);
          throw new AssertionError("accepted invalid player metadata");
        } catch (IOException expected) {
        }
      }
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
      lib = new ReplayLibrary(dir, store.prefs());
      File stored = new File(dir, "replay-library/" + A + ".json");
      String original = Files.readString(stored.toPath());
      for (String reduced :
          List.of(
              detail.replace(",[90,3,\"roshan\",0,2]", ""),
              detail.replace("melee_rax_mid", "range_rax_mid"),
              detail.replace("\"roshan\",0,2", "\"roshan\",-1,2"))) {
        require(!reduced.equals(detail), "changed downgrade fixture");
        publish(lib, playerFixture(pending, reduced), true, A);
        require(
            original.equals(Files.readString(stored.toPath())),
            "protect individual effects and objectives");
      }
      publish(lib, playerFixture(pending, detail.replace("[75,2.5,", "[75,2.51,")), true, A);
      require(Files.readString(stored.toPath()).contains("[75,2.51,"), "accept time correction");
      publish(lib, playerFixture(pending, complete + tournament), true, A);
      String saved =
          new JSONObject((String) store.preferences.get("meta:" + A))
              .getJSONArray("capabilities")
              .toString();
      require(!card(lib, A).has("playerNames"), "keep player names out of the preference index");
      for (String field :
          List.of(
              "purchases",
              "skillUpgrades",
              "extraDamage",
              "support",
              "killsByOpponent",
              "name:0",
              "permanentBuffs",
              "objectives")) require(saved.contains(field), "reparse must keep " + field);
      require(card(lib, A).getDouble("resume") == 31, "keep position after stats upgrade");
      require(
          new JSONObject((String) store.preferences.get("meta:" + A)).getInt("nativeRevision") >= 5,
          "native revision upgraded");
      require(lib.delete(A), "cleanup player fixture");
    } finally {
      pending.delete();
      new File(dir, "replay-library").delete();
      dir.delete();
      store.preferences.clear();
    }
  }
}
