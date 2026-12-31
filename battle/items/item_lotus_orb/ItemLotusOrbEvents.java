package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

/** Match-local evidence and event handlers for item_lotus_orb. */
final class ItemLotusOrbEvents {
  private final BattleStatusInput tablesIn;

  static void install(BattleRegistry registry) {
    new ItemLotusOrbEvents(registry);
  }

  private ItemLotusOrbEvents(BattleRegistry registry) {
    tablesIn = registry.require(BattleStatusInput.class);
    registry.require(BattleAttributes.class).activeEffect.on("item_lotus_orb", this::lotusActive);
  }

  private boolean lotusActive(int handle) {
    for (Modifier m : tablesIn.modifiers.values())
      if (m.parent() == handle && "modifier_item_lotus_orb_active".equals(m.name())) return true;
    return false;
  }
}
