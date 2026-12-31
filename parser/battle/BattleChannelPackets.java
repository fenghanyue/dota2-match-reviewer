package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayExport.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.processor.entities.*;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;

/** Read raw channel button transitions and visit only open handles. */
final class BattleChannelPackets {
  private final BattleInput input;
  private final BattleCastIndex castIndex;
  private final BattleStatusInput tablesIn;
  private final BattleChannelIndex channelRows;
  private final BattleChannelEvents channelsIn;

  BattleChannelPackets(BattleRegistry registry) {
    this.input = registry.require(BattleInput.class);
    this.castIndex = registry.require(BattleCastIndex.class);
    this.tablesIn = registry.require(BattleStatusInput.class);
    this.channelRows = registry.require(BattleChannelIndex.class);
    this.channelsIn = registry.require(BattleChannelEvents.class);
  }

  void updateChannels(int tick) throws IOException {
    for (Entity button : tablesIn.channelChanges.values()) {
      int id = button.getHandle();
      float value = real(n(button, "m_flChannelStartTime"), 0);
      if (!(value > 0)) {
        channelsIn.channelEnd(id);
        continue;
      }
      String k = input.spell(button);
      if (k != null) channelsIn.channelStart(channelsIn.owner(k), button, id, tick, k);
    }
    tablesIn.channelChanges.clear();
    for (int id : new ArrayList<>(channelRows.openChannels.keySet())) {
      Channel ch = channelRows.openChannels.get(id);
      channelsIn.ongoing(ch.cast().key(), id, ch);
    }
    channelsIn.afterButtons();
    for (int h : tablesIn.deleted) {
      channelsIn.channelEnd(h);
      castIndex.byAbility.remove(h);
    }
  }
}
