package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;

/** Match-local evidence and event handlers for item_ward_observer. */
final class ItemWardObserverEvents {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattleCastIndex castIndex;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleRegions areaRows;

  static void install(BattleRegistry registry) {
    new ItemWardObserverEvents(registry);
  }

  private ItemWardObserverEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    castIndex = registry.require(BattleCastIndex.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    areaRows = registry.require(BattleRegions.class);
    registry.require(BattleUnitEvents.class).placement.on("item_ward_observer", this::placedWard);
    registry.require(BattleUnitEvents.class).createWard.on("item_ward_observer", this::createWard);
  }

  // A dispenser toggle also produces an item log. Only an actual new
  // ward of the right kind in the same server packet proves placement.
  private Cast placedWard(String type, Entity owner, int tick) {
    if ("CDOTAPlayerController".equals(name(owner)))
      owner = game.reference(owner, "m_hAssignedHero");
    if (owner == null) return null;
    Cast only = null;
    for (Iterator<Cast> it = castIndex.recent.descendingIterator(); it.hasNext(); ) {
      Cast c = it.next();
      if (c.tick() != tick || c.source() != owner.getHandle() || !rules.placedWard(c.key(), type))
        continue;
      if (only != null) return null;
      only = c;
    }
    return only;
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
