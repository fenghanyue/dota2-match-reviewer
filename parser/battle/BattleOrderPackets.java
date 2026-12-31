package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayExport.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.processor.entities.*;
import skadistats.clarity.processor.runner.Context;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;

/** Orders and button changes in delivery order. Each ability admits its own hints. */
final class BattleOrderPackets {
  private final BattleFeed game;
  private final BattleRegistry registry;
  private final BattleInput input;
  private final BattleCommands commands;
  private final BattleStatusInput tablesIn;
  private final BattleCycle cycle;
  private final BattleReleases releases;
  private final BattleButtonEvents buttonInput;
  private final BattleChannelEvents channelsIn;

  BattleOrderPackets(BattleRegistry registry) {
    this.game = registry.require(BattleFeed.class);
    this.registry = registry;
    this.input = registry.require(BattleInput.class);
    this.commands = registry.require(BattleCommands.class);
    this.tablesIn = registry.require(BattleStatusInput.class);
    this.cycle = registry.require(BattleCycle.class);
    this.releases = registry.require(BattleReleases.class);
    this.buttonInput = registry.require(BattleButtonEvents.class);
    this.channelsIn = registry.require(BattleChannelEvents.class);
  }

  void order(Context ctx, CDOTAUserMsg_SpectatorPlayerUnitOrders o) {
    if (!game.active()) return;
    buttonInput.order(ctx, o);
    // A move, stop, attack or queued order also invalidates the hint.
    if (o.getUnitsCount() > 64) Arrays.fill(commands.pendingAim, null);
    else
      for (int i = 0; i < o.getUnitsCount(); i++) {
        int j = input.slot(handle(input.index(o.getUnits(i))));
        if (j >= 0) commands.pendingAim[j] = null;
      }
    if (o.getOrderType() < 5
        || (o.getOrderType() > 11
            && o.getOrderType() != 20
            && o.getOrderType() != 26
            && o.getOrderType() != 30
            && o.getOrderType() != 40)
        || !o.hasAbilityId()) return;
    Entity a = input.index(o.getAbilityId());
    String k = input.spell(a);
    registry.observe(k);
    if (k == null
        || (o.getOrderType() == 26 || o.getOrderType() == 40)
            && !buttonInput.orderType(k, k, o.getOrderType())) return;
    Point pos = o.hasPosition() ? world(o.getPosition().getX(), o.getPosition().getY()) : null;
    for (int i = 0; i < Math.min(64, o.getUnitsCount()); i++) {
      Entity source = input.index(o.getUnits(i));
      if (source == null) continue;
      if (o.getOrderType() == 20 || o.getOrderType() == 40) {
        if (commands.autoOrders.size() < 1024)
          commands.autoOrders.merge(
              handle(a), handle(source), (first, last) -> first.equals(last) ? first : 0);
        continue;
      }
      if (commands.orders.size() >= 4096) commands.orders.removeFirst();
      Order order =
          new Order(
              ctx.getTick(),
              handle(source),
              handle(a),
              k,
              o.getOrderType(),
              handle(input.index(o.getTargetIndex())),
              pos,
              o.getSequenceNumber());
      commands.orders.addLast(order);
      int j = input.slot(order.source());
      if (j >= 0 && releases.pending(order, o.getUnitsCount(), o.getQueue()))
        commands.pendingAim[j] = order;
    }
  }

  void changed(Entity e, FieldPath[] paths, int count) {
    if (!game.active()) return;
    ButtonFields fields =
        tablesIn.buttonFields.computeIfAbsent(
            e.getDtClass(),
            x ->
                new ButtonFields(
                    e.getFieldPathForName("m_flChannelStartTime"),
                    e.getFieldPathForName("m_bAutoCastState"),
                    e.getFieldPathForName("m_bAltCastState")));
    for (int j = 0; j < count; j++) {
      if (paths[j].equals(fields.channel())) tablesIn.channelChanges.put(e.getHandle(), e);
      if (paths[j].equals(fields.auto())
          || paths[j].equals(fields.alt()) && buttonInput.changed(input.spell(e)))
        commands.autoChanges.add(e.getHandle());
    }
  }

  void actions(int tick) throws IOException {
    cycle.beforeActions(tick);
    for (var order : commands.autoOrders.entrySet()) {
      int handle = order.getKey(), source = order.getValue(), j = input.slot(source);
      if (j < 0 || !commands.autoChanges.contains(handle)) continue;
      Entity button = input.entity(handle);
      String k = input.spell(button);
      if (k != null) channelsIn.mode(channelsIn.owner(k), handle, source, j, tick, k, button);
    }
    commands.autoOrders.clear();
    commands.autoChanges.clear();
    cycle.afterActions(tick);
  }

  void trim(int t) {
    while (!commands.orders.isEmpty() && t - commands.orders.peekFirst().tick() > 200)
      commands.orders.removeFirst();
  }

  void reset() {
    Arrays.fill(commands.pendingAim, null);
    commands.autoOrders.clear();
    commands.autoChanges.clear();
    commands.orders.clear();
  }
}
