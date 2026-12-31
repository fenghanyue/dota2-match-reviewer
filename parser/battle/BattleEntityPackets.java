package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayExport.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.processor.entities.*;
import skadistats.clarity.processor.runner.Context;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;

/** Raw handles, class and definition notifications. Keep last coordinates until the packet ends. */
final class BattleEntityPackets {
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattleStatusInput tablesIn;
  private final BattleRegions areaRows;
  private final BattleEntityEvents unitsIn;
  private final BattleUnitEvents unitFilters;
  private final BattleObjectiveLog objectives;

  BattleEntityPackets(BattleRegistry registry) {
    this.game = registry.require(BattleFeed.class);
    this.rules = registry.require(BattleRules.class);
    this.input = registry.require(BattleInput.class);
    this.journal = registry.require(BattleJournal.class);
    this.tablesIn = registry.require(BattleStatusInput.class);
    this.areaRows = registry.require(BattleRegions.class);
    this.unitsIn = registry.require(BattleEntityEvents.class);
    this.unitFilters = registry.require(BattleUnitEvents.class);
    this.objectives = registry.require(BattleObjectiveLog.class);
  }

  void onObservedChange(Entity e, FieldPath[] paths, int count) {
    unitsIn.updated(BattleProviders.entitySource(name(e)), e, paths, count);
  }

  void created(Entity e) {
    String type = name(e);
    unitsIn.created(BattleProviders.entitySource(type), type, e);
    objectives.created(type, e);
    if (e.hasProperty("CBodyComponent.m_cellX")
        && e.hasProperty("m_hOwnerEntity")
        && (game.active()
            || game.startTick() < 0
                && unitFilters.opening(BattleProviders.entitySource(type), type)))
      tablesIn.newUnits.add(e.getHandle());
  }

  void deleted(Entity e) {
    unitsIn.deleted(BattleProviders.entitySource(name(e)), e);
    if (game.active()) {
      tablesIn.deleted.add(e.getHandle());
      // A deletion may precede a launch with the same full handle in this packet.
      String unit = game.unitName(e);
      if ("npc_dota_thinker".equals(unit)) {
        Point point = position(e);
        if (point != null) tablesIn.removedThinkers.put(e.getHandle(), point);
      } else unitFilters.finalPosition(BattleProviders.distinctUnit(unit), unit, e);
    } else {
      objectives.remove(e.getHandle());
    }
  }

  void sound(
      Context ctx, skadistats.clarity.wire.shared.s2.proto.S2GameEvents.CMsgSosStartSoundEvent m) {
    if (game.active()) unitsIn.sound(BattleProviders.soundSource(m.getSoundeventHash()), ctx, m);
  }

  private void unitStart(int handle, int tick) throws IOException {
    if (input.slot(handle) >= 0) return;
    Entity e = input.entity(handle);
    if (e == null) return;
    String unit = game.unitName(e);
    String specific = input.definition(e);
    if (unitFilters.dedicated(BattleProviders.distinctUnit(specific), specific, e, tick)) return;
    unitFilters.identified(BattleProviders.distinctUnit(unit), unit, e, handle, tick);
    Area attached = areaRows.active.get(handle);
    if (attached != null) {
      if ((attached.evidence & BattleRules.SUMMON) != 0 && specific != null)
        attached.bindingName = journal.key(specific);
      return;
    }
    if (BattleRules.ward(specific)) {
      Cast c =
          unitFilters.placement(
              BattleProviders.distinctUnit(specific),
              specific,
              game.reference(e, "m_hOwnerEntity"),
              tick);
      if (c != null) unitFilters.createWard(c.key(), handle, specific, e, c);
    } else {
      String ability = rules.summon(unit, specific);
      if (ability != null) unitFilters.spawn(ability, ability, handle, e, tick, specific, unit);
    }
  }

  void flush(int tick) throws IOException {
    for (int id : tablesIn.newUnits) unitStart(id, tick);
  }
}
