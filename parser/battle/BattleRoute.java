package io.github.fenghanyue.dotareplay;

import java.util.*;

/** Direct dispatch by the owner of an observed key. The source handle is part of the event. */
final class BattleRoute<T> {
  private final Map<String, BattleSignal.Listener<T>> byOwner = new HashMap<>();
  private final BattleRegistry registry;
  private final ReplayProfile profile;
  private final String event;

  BattleRoute(BattleRegistry registry, String event) {
    this.registry = registry;
    this.profile = registry.require(ReplayProfile.class);
    this.event = event;
  }

  void on(String owner, T handler) {
    if (byOwner.putIfAbsent(owner, new BattleSignal.Listener<>(owner, 0, handler, profile, event))
        != null) throw new IllegalStateException("Duplicate handler " + owner + " " + event);
  }

  boolean installed(String owner) {
    return byOwner.containsKey(owner);
  }

  BattleSignal.Listener<T> key(String skill) {
    return owner(BattleCatalog.owner(skill));
  }

  BattleSignal.Listener<T> owner(String owner) {
    if (owner == null) return null;
    var current = byOwner.get(owner);
    if (current != null) return current;
    registry.enable(owner);
    return byOwner.get(owner);
  }
}
