package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayExport.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.processor.entities.*;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;

/** Deliver each active measurement to its source before the next position sample. */
final class BattleMotionDispatch {
  private final BattleMotionIndex forceIndex;
  private final BattleControllerEvents controllers;

  BattleMotionDispatch(BattleRegistry registry) {
    this.forceIndex = registry.require(BattleMotionIndex.class);
    this.controllers = registry.require(BattleControllerEvents.class);
  }

  void finishDisplacements() throws IOException {
    if (forceIndex.displacements.isEmpty()) return;
    for (var it = forceIndex.displacements.values().iterator(); it.hasNext(); ) {
      Displacement d = it.next();
      if (controllers.displaced(d.cast().key(), d)) it.remove();
    }
  }

  void endMotions(int tick) throws IOException {
    for (var it = forceIndex.forced.entrySet().iterator(); it.hasNext(); ) {
      var entry = it.next();
      Motion m = entry.getValue();
      if (controllers.ended(m.cast().key(), entry.getKey(), m, tick)) it.remove();
    }
    controllers.sampled();
  }

  void reset() {
    forceIndex.displacements.clear();
  }
}
