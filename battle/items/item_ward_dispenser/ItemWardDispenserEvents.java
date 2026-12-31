package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import skadistats.clarity.model.*;

/** Match-local evidence and event handlers for item_ward_dispenser. */
final class ItemWardDispenserEvents {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattleRegions areaRows;

  static void install(BattleRegistry registry) {
    new ItemWardDispenserEvents(registry);
  }

  private ItemWardDispenserEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    areaRows = registry.require(BattleRegions.class);
    registry.require(BattleUnitEvents.class).createWard.on("item_ward_dispenser", this::createWard);
  }

  private void createWard(int handle, String specific, Entity e, Cast c) throws IOException {
    if (integer(n(e, "m_iTeamNum"), -1) != integer(n(input.entity(c.source()), "m_iTeamNum"), 0))
      return;
    int life = 0;
    Area z =
        areaRows.begin(
            c,
            handle,
            0,
            Math.max(c.time(), input.now),
            life,
            position(e),
            BattleRules.ENTITY | BattleRules.SUMMON);
    if (specific != null) z.bindingName = journal.key(specific);
    areaRows.active.put(handle, z);
  }
}
