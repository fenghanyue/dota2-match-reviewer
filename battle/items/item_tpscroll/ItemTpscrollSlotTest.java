package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.util.*;

final class ItemTpscrollSlotTest {
  public static void main(String[] args) {
    var packets = new ReplayPackets();
    packets.table("EntityNames", "item_tpscroll", "item_other");
    var profile = new ReplayProfile(System::nanoTime);
    var equipment = new ReplayEquipment(packets.raw, profile);
    var seen = new ArrayList<String>();
    equipment.onFirstSource(seen::add);
    var hero = packets.unit(3, 1);
    var scroll = packets.unit(4, 0).with("m_iCurrentCharges", 2);
    var wrong = packets.unit(5, 1);
    var slot = "m_hItems." + SHORT[15];
    assert equipment.teleport(hero) == null;
    hero.with(slot, 16777215);
    assert Arrays.equals(equipment.teleport(hero), a());
    hero.with(slot, wrong.getHandle());
    assert equipment.teleport(hero) == null;
    assert seen.isEmpty();
    assert profile.snapshot(BattleCatalog.owners()).get("active").equals(Set.of());
    hero.with(slot, scroll.getHandle());
    assert Arrays.equals(equipment.teleport(hero), a("tpscroll", 2));
    scroll.with("m_iCurrentCharges", -1);
    assert Arrays.equals(equipment.teleport(hero), a("tpscroll", null));
    scroll.setExistent(false);
    assert equipment.teleport(hero) == null;
    assert seen.equals(List.of("item_tpscroll"));
    var result = profile.snapshot(BattleCatalog.owners());
    assert result.get("active").equals(Set.of("item_tpscroll"));
    var rows = (List<?>) result.get("modules");
    assert rows.size() == 1;
    var count = (Map<?, ?>) rows.get(0);
    assert count.get("name").equals("item.item_tpscroll.slot");
    assert count.get("calls").equals(2L) && count.get("events").equals(2L);
  }
}
