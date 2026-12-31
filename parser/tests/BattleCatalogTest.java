package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleOwnerTest.*;

import java.util.*;

final class BattleCatalogTest {
  public static void main(String[] args) {
    assert BattleCatalog.owners().containsAll(BattleCatalog.providers());
    assert BattleCatalog.owner(FOREIGN_A).equals(FOREIGN);
    assert BattleCatalog.owner(FOREIGN_B).equals(FOREIGN);
    assert BattleCatalog.kind(ROSTER).equals("hero");
    assert BattleCatalog.kind(ITEM).equals("item");
    assert BattleCatalog.kind("unregistered").equals("event");
    assert BattleCatalog.owner("missing") == null;
    assert BattleRules.of(FOREIGN_A) == BattleRules.of(FOREIGN_B);
    assert BattleRules.of(FOREIGN_A) != BattleRules.of(ITEM_KEY);
    assert BattleRules.of(ITEM_KEY).owner().equals(ITEM);
    assert BattleCatalog.innateOwner("missing") == null;
    assert BattleCatalog.channel("missing", 1) == 0;
    assert BattleCatalog.radius("missing", 3) == 0;
    assert !BattleCatalog.ultimate("missing");
    for (var index :
        List.of(
            BattleCatalog.providers(), BattleCatalog.owners(), BattleCatalog.passiveUltimates())) {
      try {
        index.add("modified");
        throw new AssertionError("Externally writable catalog");
      } catch (UnsupportedOperationException expected) {
      }
    }
    for (int i = 7052; i <= 7058; i++) {
      var test = new BattleRules("dota_v" + i);
      assert test.known() == (i >= 7053 && i <= 7057);
    }
    String previous = System.getProperty("replay.disableRules");
    try {
      System.setProperty("replay.disableRules", FOREIGN_A + "," + ITEM_KEY);
      var one = new BattleRules("dota_v7057");
      System.setProperty("replay.disableRules", "*");
      var all = new BattleRules("dota_v7057");
      assert !one.enabled(FOREIGN_A) && !one.enabled(ITEM_KEY) && one.enabled(FOREIGN_B);
      assert !all.enabled(FOREIGN_A) && !all.enabled(FOREIGN_B);
      assert !new BattleRules(null).known();
    } finally {
      if (previous == null) System.clearProperty("replay.disableRules");
      else System.setProperty("replay.disableRules", previous);
    }
    System.out.println("OK immutable provider index, map versions and per-run rule exclusions");
  }
}
