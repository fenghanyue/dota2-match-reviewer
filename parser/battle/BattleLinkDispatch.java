package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleLinkIndex.Connection;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.processor.entities.*;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;

/** Preserve the two ordered passes over newly observed endpoints for active subscribers. */
final class BattleLinkDispatch {
  private final BattleStatusInput tablesIn;
  private final BattleLinkIndex beams;
  private final BattleLinkEvents linkInput;

  BattleLinkDispatch(BattleRegistry registry) {
    this.tablesIn = registry.require(BattleStatusInput.class);
    this.beams = registry.require(BattleLinkIndex.class);
    this.linkInput = registry.require(BattleLinkEvents.class);
  }

  void updateConnections(int tick) throws IOException {
    for (var it = beams.legs.values().iterator(); it.hasNext(); ) {
      if (it.next().expire()) it.remove();
    }
    for (var it = beams.connecting.values().iterator(); it.hasNext(); ) {
      if (it.next().retire()) it.remove();
    }
    linkInput.afterActive(tick);
    // The two table entries can be delivered in either order.
    for (Modifier m : tablesIn.pendingMods) {
      String key = BattleRules.connectionSource(m.name());
      if (key != null) linkInput.observed(key, m, tick, key);
    }
    if (beams.connecting.isEmpty()) return;
    for (Modifier m : tablesIn.pendingMods) {
      Connection s = beams.connecting.get(m.ability());
      if (s != null) s.inspect(m, tick);
    }
    for (var current : beams.connecting.values()) current.launches(tick);
  }

  void finish(Map<String, Object> out) throws IOException {
    for (Connection s : beams.connecting.values()) s.truncate();
    for (var leg : beams.legs.values()) leg.truncate();
    if (!beams.connections.isEmpty()) out.put("connections", beams.connections);
  }

  void reset() {
    beams.connecting.clear();
    beams.legs.clear();
    beams.movementMarkers.clear();
  }
}
