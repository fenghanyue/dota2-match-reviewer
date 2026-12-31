package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;

import skadistats.clarity.processor.runner.Context;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;

/** Notify subscribers of packet orders and read the owner-specific button fields. */
final class BattleButtonEvents {
  final BattleSignal<OrderHandler> order;
  final BattleRoute<OrderTypeHandler> orderType;
  final BattleRoute<AltHandler> alt;

  BattleButtonEvents(BattleRegistry registry) {
    var profile = registry.require(ReplayProfile.class);
    order = new BattleSignal<>(profile, "order");
    orderType = new BattleRoute<>(registry, "orderType");
    alt = new BattleRoute<>(registry, "alt");
  }

  interface OrderHandler {
    void receive(Context ctx, CDOTAUserMsg_SpectatorPlayerUnitOrders o);
  }

  void order(Context ctx, CDOTAUserMsg_SpectatorPlayerUnitOrders o) {
    var entries = this.order.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive(ctx, o);
      }
    }
  }

  interface OrderTypeHandler {
    boolean receive(String k, int type);
  }

  boolean orderType(String sourceKey, String k, int type) {
    var listener = this.orderType.key(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        return listener.handle.receive(k, type);
      }
    return false;
  }

  interface AltHandler {
    boolean receive(String k);
  }

  boolean alt(String sourceKey, String k) {
    var listener = this.alt.key(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        return listener.handle.receive(k);
      }
    return false;
  }

  boolean changed(String key) {
    return alt(key, key);
  }
}
