package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.util.*;

final class BattleJournalTest {
  public static void main(String[] args) throws Exception {
    var input = new BattleInput(new BattleTestFeed().feed, () -> null, () -> null, () -> null);
    var journal = new BattleJournal(input);
    assert journal.key(null) == -1 && journal.key("bad/name") == -1;
    assert journal.key("a".repeat(97)) == -1 && journal.key("a".repeat(96)) == 0;
    assert journal.key("z") == 1 && journal.key("b") == 2 && journal.key("z") == 1;
    assert new ArrayList<>(journal.names.keySet()).equals(List.of("a".repeat(96), "z", "b"));
    for (int i = 3; i < 16384; i++) assert journal.key("raw" + i) == i;
    assert journal.key("overflow") == -1 && journal.key("z") == 1;
    input.advance(123, 1);
    journal.unknown("signal", "fixture", "actor");
    input.advance(789, 21);
    journal.unknown("signal", "fixture", "actor");
    journal.unknown("signal", "bad/name", null);
    assert Arrays.equals(
        journal.unknown.get("signal/fixture/actor"), a("signal", "fixture", "actor", 123, 2));
    assert Arrays.equals(journal.unknown.get("signal//"), a("signal", "", "", 789, 1));
    for (int i = 2; i <= 2048; i++) journal.unknown("signal", "raw" + i, "actor");
    assert journal.unknown.size() == 2048
        && journal.diagnostics.equals(Map.of("signal", 2050, "unknownOverflow", 1));
    for (int i = 0; i < 1900000; i++) journal.point();
    try {
      journal.point();
      throw new AssertionError("point limit");
    } catch (ReplayIO.SizeLimit expected) {
    }
    var row = a(123);
    for (int i = 0; i < 350000; i++) {
      journal.add(journal.moves, row);
      journal.moves.clear();
    }
    try {
      journal.add(journal.casts, row);
      throw new AssertionError("row limit");
    } catch (ReplayIO.SizeLimit expected) {
    }
    assert journal.casts.isEmpty();
    var next = new BattleJournal(input);
    next.point();
    next.add(next.moves, row);
    assert next.moves.size() == 1 && next.names.isEmpty() && next.unknown.isEmpty();
    System.out.println(
        "OK wire dictionary order, diagnostics, aggregate limits, empty state on next replay");
  }
}
