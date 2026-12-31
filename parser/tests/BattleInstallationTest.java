package io.github.fenghanyue.dotareplay;

import java.util.*;

/** Exercise the real factories, including configurations absent from the replay corpus. */
final class BattleInstallationTest {
  public static void main(String[] args) {
    var profile = new ReplayProfile(System::nanoTime);
    var source = new BattleTestFeed(profile);
    var battle = new BattleExport(source.feed, "dota_v7055");
    assert profile.snapshot(BattleCatalog.owners()).get("active").equals(Set.of());
    for (String id : BattleCatalog.owners()) {
      battle.enable(id);
      battle.enable(id);
    }
    var data = profile.snapshot(BattleCatalog.owners());
    assert data.get("observed").equals(BattleCatalog.owners());
    assert data.get("active").equals(BattleCatalog.providers());
    assert data.get("installed").equals(BattleCatalog.providers());
    assert data.get("executed").equals(Set.of());
    var unused = new TreeSet<>(BattleCatalog.owners());
    unused.removeAll(BattleCatalog.providers());
    assert data.get("inactive").equals(unused);
    assert ((List<?>) data.get("modules")).size() == BattleCatalog.providers().size();
    for (Object row : (List<?>) data.get("modules")) {
      Map<?, ?> counter = (Map<?, ?>) row;
      assert ((String) counter.get("name")).endsWith(".install");
      assert counter.get("calls").equals(1L) : counter;
      assert counter.get("events").equals(0L);
    }

    var empty = new ReplayProfile(System::nanoTime);
    new BattleExport(new BattleTestFeed(empty).feed, "dota_v7055");
    assert empty.snapshot(BattleCatalog.owners()).get("inactive").equals(BattleCatalog.owners());
    System.out.println("OK real installation and independent replay lifetime");
  }
}
