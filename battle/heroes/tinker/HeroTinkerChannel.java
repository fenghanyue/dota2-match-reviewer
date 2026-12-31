package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.io.IOException;
import skadistats.clarity.model.*;

/** Channel and button observations for tinker. */
final class HeroTinkerChannel {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattleCastIndex castIndex;
  private final BattleFeed game;
  private final BattleChannelIndex channelRows;
  private final BattleChannelEvents channelsIn;
  private final BattleStatusInput tablesIn;

  static void install(BattleRegistry registry) {
    new HeroTinkerChannel(registry);
  }

  private HeroTinkerChannel(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    castIndex = registry.require(BattleCastIndex.class);
    game = registry.require(BattleFeed.class);
    channelRows = registry.require(BattleChannelIndex.class);
    channelsIn = registry.require(BattleChannelEvents.class);
    tablesIn = registry.require(BattleStatusInput.class);
    registry.require(BattleChannelEvents.class).channelStart.on("tinker", this::channelStart);
    channelsIn.ongoing.on("tinker", this::ongoing);
    registry.require(BattleChannelEvents.class).close.on("tinker", this::close);
    registry.require(BattleChannelEvents.class).mode.on("tinker", this::mode);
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
    Teleport destination = null;
    if ("tinker_keen_teleport".equals(k)) {
      var entry = tablesIn.endpoint("modifier_teleporting", id);
      if (entry != null) {
        var v = entry.getVEnd();
        destination =
            new Teleport(
                world(v.getX(), v.getY()), millis(entry.getDuration()), entry.getSerialNum());
      }
    }
    channelRows.openChannels.put(id, new Channel(c.time(), c, normal, destination, input.packet()));
  }

  private void ongoing(int id, Channel ch) throws IOException {
    if (ch.tp() != null && tablesIn.endedMods.contains(ch.tp().serial())) channelsIn.channelEnd(id);
  }

  private void close(int handle, Channel ch) throws IOException {
    int end = input.now;
    if (end <= ch.start()) return;
    Point dest = ch.tp() == null ? null : ch.tp().destination();
    journal.add(
        journal.channels, ch.start(), end, ch.cast().id(), ch.normal(), handle, x(dest), y(dest));
    Cast c = ch.cast();
    if (dest == null || c.slot() < 0 || c.origin() == null) return;
    Entity hero = game.hero(c.slot());
    Point landed = position(hero);
    if (landed != null && landed.distance(dest) < 300 && c.origin().distance(landed) > 300)
      journal.add(
          journal.moves,
          end,
          end,
          c.id(),
          c.slot(),
          x(c.origin()),
          y(c.origin()),
          x(landed),
          y(landed),
          input.mask(hero));
  }

  private void mode(int handle, int source, int j, int tick, String k, Entity button)
      throws IOException {
    if (k == null || handle(input.findButton(game.hero(j), k)) != handle) return;
    if (p(button, "m_bAutoCastState") instanceof Boolean on)
      journal.add(
          journal.actions, input.now, journal.key(k), j, source, handle, on ? 1 : 0, -1, tick, 0);
  }
}
