package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;

import skadistats.clarity.model.*;

/**
 * Actor queries use the actual log actor. Key-based listeners receive accepted releases, including
 * copies.
 */
final class BattleActors {
  final BattleRoute<SecondaryHandler> secondary;
  final BattleRoute<ActorSlotHandler> actorSlot;
  final BattleRoute<WithoutOrderHandler> withoutOrder;
  final BattleSignal<MissingHandler> missing;
  final BattleRoute<ObservedCopyHandler> observedCopy;
  final BattleRoute<InventoryOwnerHandler> inventoryOwner;

  BattleActors(BattleRegistry registry) {
    var profile = registry.require(ReplayProfile.class);
    secondary = new BattleRoute<>(registry, "secondary");
    actorSlot = new BattleRoute<>(registry, "actorSlot");
    withoutOrder = new BattleRoute<>(registry, "withoutOrder");
    missing = new BattleSignal<>(profile, "missing");
    observedCopy = new BattleRoute<>(registry, "observedCopy");
    inventoryOwner = new BattleRoute<>(registry, "inventoryOwner");
  }

  interface SecondaryHandler {
    boolean receive(Log l, Entity other, int source, Order o);
  }

  boolean secondary(String sourceKey, Log l, Entity other, int source, Order o) {
    var listener = this.secondary.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        return listener.handle.receive(l, other, source, o);
      }
    return false;
  }

  interface ActorSlotHandler {
    int receive(int original, int source, int normal);
  }

  int actorSlot(String sourceKey, int original, int source, int normal) {
    var listener = this.actorSlot.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        return listener.handle.receive(original, source, normal);
      }
    return normal;
  }

  interface WithoutOrderHandler {
    BattleActors.Origin receive(Log l, int source, Entity unit);
  }

  BattleActors.Origin withoutOrder(String sourceKey, Log l, int source, Entity unit) {
    var listener = this.withoutOrder.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        return listener.handle.receive(l, source, unit);
      }
    return null;
  }

  record Origin(int source, int flags) {}

  interface MissingHandler {
    Entity receive(Log l);
  }

  Entity missing(Log l) {
    var entries = this.missing.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        Entity value = listener.handle.receive(l);
        if (value != null) return value;
      }
    }
    return null;
  }

  interface ObservedCopyHandler {
    boolean receive(Cast c);
  }

  boolean observedCopy(String sourceKey, Cast c) {
    var listener = this.observedCopy.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        return listener.handle.receive(c);
      }
    return false;
  }

  interface InventoryOwnerHandler {
    boolean receive(int owner, Entity parent, String unit, Modifier m, Cast c);
  }

  boolean inventoryOwner(
      String sourceKey, int owner, Entity parent, String unit, Modifier m, Cast c) {
    var listener = this.inventoryOwner.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        return listener.handle.receive(owner, parent, unit, m, c);
      }
    return false;
  }
}
