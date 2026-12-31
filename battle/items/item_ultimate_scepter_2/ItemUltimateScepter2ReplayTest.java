package io.github.fenghanyue.dotareplay;

import java.util.*;

final class ItemUltimateScepter2ReplayTest {
  public static void main(String[] args) throws Exception {
    var effects = new HashMap<String, Integer>();
    var profile = new ReplayProfile(System::nanoTime);
    BattleProviders.permanent(effects, "modifier_item_ultimate_scepter", 17, profile);
    assert effects.isEmpty();
    assert profile.snapshot(BattleCatalog.owners()).get("active").equals(Set.of());
    for (String key :
        List.of(
            "modifier_item_ultimate_scepter_consumed",
            "modifier_item_ultimate_scepter_consumed_alchemist")) {
      BattleProviders.permanent(effects, key, 0, profile);
      assert effects.equals(Map.of("ultimate_scepter_2", 1));
    }
    var report = profile.snapshot(BattleCatalog.owners());
    assert report.get("executed").equals(Set.of("item_ultimate_scepter_2"));
    assert report.get("installed").equals(Set.of());
    var modules = (List<?>) report.get("modules");
    var counter = (Map<?, ?>) modules.get(0);
    assert modules.size() == 1
        && "item.item_ultimate_scepter_2.permanent".equals(counter.get("name"));
    assert counter.get("events").equals(2L) && counter.get("calls").equals(2L);
  }
}
