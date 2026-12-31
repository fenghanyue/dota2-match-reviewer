package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayExport.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleCopyIndex.Replica;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.processor.entities.*;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;

/** Gather creator, controller, observed model and owner independently for copy subscribers. */
final class BattleCopyPackets {
  private final BattleFeed game;
  private final BattleInput input;
  private final BattleCopyIndex copyRows;
  private final BattleCycle cycle;
  private final BattleCopyEvents lineage;

  BattleCopyPackets(BattleRegistry registry) {
    this.game = registry.require(BattleFeed.class);
    this.input = registry.require(BattleInput.class);
    this.copyRows = registry.require(BattleCopyIndex.class);
    this.cycle = registry.require(BattleCycle.class);
    this.lineage = registry.require(BattleCopyEvents.class);
  }

  private void finishPhases(int end, boolean closing) throws IOException {
    for (var it = copyRows.livePhases.values().iterator(); it.hasNext(); ) {
      Object[] row = it.next();
      if (lineage.phaseEnd((String) row[2], row, end, closing)) it.remove();
    }
  }

  private void replicaTick(int tick) throws IOException {
    lineage.begin(tick);
    for (Birth b : copyRows.births.values()) {
      Entity unit = input.entity(b.parent());
      if (lineage.reflection(b.parent())) continue;
      if (unit == null || input.slot(b.parent()) >= 0 || !awake(unit)) continue;
      int model = input.slot(integer(n(unit, "m_hReplicatingOtherHeroModel"), 0));
      if (lineage.original(b, unit)) continue;
      if (model < 0) continue;
      int owner = input.ownerSlot(unit);
      Replica creator = copyRows.copies.get(b.creator());
      int actor = creator == null ? input.slot(b.creator()) : creator.owner;
      if (actor < 0) continue;
      String skill = lineage.explicit(actor, model, owner, b, unit);
      if (skill == null && (actor != model || !lineage.implicit(actor, model, owner))) continue;
      if (owner < 0
          || integer(n(unit, "m_iTeamNum"), 0) != integer(n(game.hero(actor), "m_iTeamNum"), -1))
        continue;
      Replica old = copyRows.copies.get(b.parent());
      if (old != null && old.birth.serial() == b.serial()) continue;
      if (old != null) old.close(input.now);
      String source = game.heroName(actor);
      skill = lineage.assigned(source, actor, skill, b, unit);
      if (skill != null) source = BattleCatalog.owner(skill);
      lineage.record(source, actor, model, owner, skill, unit, tick, b);
    }
    copyRows.births.clear();
    copyRows.variants.clear();
    for (var it = copyRows.copies.values().iterator(); it.hasNext(); ) {
      Replica r = it.next();
      Entity unit = input.entity(r.birth.parent());
      if (r.update(unit)) it.remove();
    }
  }

  void flush(int t) throws IOException {
    if (!copyRows.livePhases.isEmpty()) finishPhases(input.now, false);
    cycle.beforeCopies(t);
    if (lineage.running()) replicaTick(t);
  }

  void finish() throws IOException {
    finishPhases(input.now + 1, true);
    for (Replica r : copyRows.copies.values()) r.close(input.now + 1);
  }
}
