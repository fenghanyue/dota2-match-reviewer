package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.LibraryFixtures.require;

import android.util.JsonReader;
import java.io.IOException;
import java.io.StringReader;

/** Exact streaming limits, forward references and primitive data boundaries. */
final class ReplayStreamTest {
  interface Read {
    void run() throws IOException;
  }

  private static void reject(String reason, Read action) throws IOException {
    try {
      action.run();
      throw new AssertionError("unexpectedly accepted " + reason);
    } catch (IOException expected) {
      require(expected.getMessage().contains(reason), expected.getMessage());
    }
  }

  private static void decode(String text) throws IOException {
    try (var reader = new JsonReader(new StringReader(text))) {
      ReplayJson.inspectValue(reader, 1);
    }
  }

  static void run() throws IOException {
    var checks = new ReplayChecks();
    for (int i = 0; i < 350000; i++) require(!checks.tooManyFacts(), "early record cutoff");
    require(checks.tooManyFacts(), "late record cutoff");
    for (int i = 0; i < 2600000; i++) require(!checks.tooManyPoints(), "early point cutoff");
    require(checks.tooManyPoints(), "late point cutoff");
    checks.player(3);
    checks.name(2);
    checks.cast(4);
    checks.checkReferences(4, 3, 5);
    reject("battle references", () -> checks.checkReferences(3, 3, 5));
    reject("battle references", () -> checks.checkReferences(4, 2, 5));
    reject("battle references", () -> checks.checkReferences(4, 3, 4));
    checks.through(2, "second", 1023);
    checks.through(1, "first", 1011);
    checks.through(1, "first", 1000);
    reject("first", () -> checks.checkDuration(1.009));
    reject("second", () -> checks.checkDuration(1.010));
    checks.checkDuration(1.022);
    new ReplayChecks().checkReferences(0, 0, 0);
    require(ReplayJson.insideMap(1, 32767), "inside");
    require(!ReplayJson.insideMap(0, 32767) && !ReplayJson.insideMap(1, 32768), "outside");
    decode("[".repeat(15) + "0" + "]".repeat(15));
    reject("unexpected nesting", () -> decode("[".repeat(16) + "0" + "]".repeat(16)));
    decode("{\"a_b-2\":[true, false, 0, null, \"" + "x".repeat(96) + "\"]}");
    reject("invalid data string", () -> decode("[\"" + "x".repeat(97) + "\"]"));
    reject("invalid key", () -> decode("{\"in valid\":1}"));
    var pickup = new ReplayMapPickups();
    pickup.binding(4, -1);
    pickup.binding(4, 255);
    reject("regions rune binding", pickup::check);
    pickup.name("dota_item_rune", 4);
    pickup.check();
    reject("regions", () -> pickup.binding(5, 1));
    reject("regions", () -> pickup.binding(4, 1.5));
    reject("regions", () -> pickup.binding(4, 256));
    System.out.println("PASS Android streaming limits, duration priority and references");
  }
}
