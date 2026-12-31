package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.io.IOException;
import skadistats.clarity.model.*;

/** Channel and button observations for polar_furbolg_ursa_warrior_thunder_clap. */
final class UnitPolarFurbolgUrsaWarriorThunderClapChannel {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattleCastIndex castIndex;
  private final BattleFeed game;
  private final BattleChannelIndex channelRows;
  private final BattleChannelEvents channelsIn;

  static void install(BattleRegistry registry) {
    new UnitPolarFurbolgUrsaWarriorThunderClapChannel(registry);
  }

  private UnitPolarFurbolgUrsaWarriorThunderClapChannel(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    castIndex = registry.require(BattleCastIndex.class);
    game = registry.require(BattleFeed.class);
    channelRows = registry.require(BattleChannelIndex.class);
    channelsIn = registry.require(BattleChannelEvents.class);
    registry
        .require(BattleChannelEvents.class)
        .channelStart
        .on("polar_furbolg_ursa_warrior_thunder_clap", this::channelStart);
    registry
        .require(BattleChannelEvents.class)
        .close
        .on("polar_furbolg_ursa_warrior_thunder_clap", this::close);
    registry
        .require(BattleChannelEvents.class)
        .mode
        .on("polar_furbolg_ursa_warrior_thunder_clap", this::mode);
  }

  private void channelStart(Entity button, int id, int tick, String k) throws IOException {
    Cast c = castIndex.byAbility.get(id);
    if (c == null || !c.key().equals(k) || input.now - c.time() > 200)
      c = castIndex.closest(k, handle(game.reference(button, "m_hCaster")), id, 200);
    if (c == null) {
      journal.note("unmatchedChannel");
      return;
    }
    Channel old = channelRows.openChannels.get(id);
    if (old != null && old.cast() == c) return;
    channelsIn.channelEnd(id);
    int normal = BattleCatalog.channel(k, c.level());
    channelRows.openChannels.put(id, new Channel(c.time(), c, normal, null, input.packet()));
  }

  private void close(int handle, Channel ch) throws IOException {
    int end = input.now;
    if (end <= ch.start()) return;
    Point dest = null;
    journal.add(
        journal.channels, ch.start(), end, ch.cast().id(), ch.normal(), handle, x(dest), y(dest));
  }

  private void mode(int handle, int source, int j, int tick, String k, Entity button)
      throws IOException {
    if (k == null || handle(input.findButton(game.hero(j), k)) != handle) return;
    if (p(button, "m_bAutoCastState") instanceof Boolean on)
      journal.add(
          journal.actions, input.now, journal.key(k), j, source, handle, on ? 1 : 0, -1, tick, 0);
  }
}
