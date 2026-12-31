package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;

import java.io.IOException;

/** Deliver modifier and launch evidence to the subscribers of the linked entities. */
final class BattleLinkEvents {
  final BattleSignal<AfterActiveHandler> afterActive;
  final BattleRoute<ObservedHandler> observed;

  BattleLinkEvents(BattleRegistry registry) {
    var profile = registry.require(ReplayProfile.class);
    afterActive = new BattleSignal<>(profile, "afterActive");
    observed = new BattleRoute<>(registry, "observed");
  }

  interface AfterActiveHandler {
    void receive(int tick) throws IOException;
  }

  void afterActive(int tick) throws IOException {
    var entries = this.afterActive.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive(tick);
      }
    }
  }

  interface ObservedHandler {
    void receive(Modifier m, int tick, String key) throws IOException;
  }

  void observed(String sourceKey, Modifier m, int tick, String key) throws IOException {
    var listener = this.observed.key(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        listener.handle.receive(m, tick, key);
      }
  }
}
