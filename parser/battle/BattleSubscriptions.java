package io.github.fenghanyue.dotareplay;

import java.util.*;

/** Sparse raw event subscriptions. No per-event filtering across unrelated modules. */
final class BattleSubscriptions<T> {
  private final Map<String, BattleSignal<T>> routes = new HashMap<>();
  private final ReplayProfile profile;
  private final String event;

  BattleSubscriptions(ReplayProfile profile, String event) {
    this.profile = profile;
    this.event = event;
  }

  void on(String owner, int ordinal, T listener, String... keys) {
    for (String key : keys)
      routes
          .computeIfAbsent(key, k -> new BattleSignal<>(profile, event + "." + k))
          .on(owner, ordinal, listener);
  }

  List<BattleSignal.Listener<T>> listeners(String key) {
    BattleSignal<T> signal = routes.get(key);
    return signal == null ? Collections.emptyList() : signal.listeners();
  }
}
