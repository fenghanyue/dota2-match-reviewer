package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.util.*;
import skadistats.clarity.model.*;

final class ItemTpscrollSlot {
  static Object[] read(
      ReplayEntities raw,
      Entity hero,
      Set<String> itemKeys,
      java.util.function.Consumer<String> firstSeen,
      ReplayProfile profile) {
    // Source 2 stores the dedicated TP scroll in slot 15, separate from main/backpack.
    String slot = "m_hItems." + SHORT[15];
    Number handle = n(hero, slot);
    if (handle == null) return null;
    if (handle.intValue() == 16777215) return a();
    Entity item = raw.reference(hero, slot);
    if (!"tpscroll".equals(raw.entityKey(item, "item"))) return null;
    try (var timing = profile.owner("item_tpscroll", "slot", 1)) {
      if (itemKeys.add("tpscroll")) firstSeen.accept("item_tpscroll");
      Number charges = n(item, "m_iCurrentCharges");
      return a("tpscroll", charges != null && charges.intValue() >= 0 ? charges : null);
    }
  }
}
