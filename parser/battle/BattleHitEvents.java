package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.io.IOException;

/**
 * Dispatch individual damage and healing logs by the original inflictor, carrying the actual actor.
 */
final class BattleHitEvents {
  final BattleRoute<ObservedHandler> observed;
  final BattleSignal<AdditionalTargetHandler> additionalTarget;

  BattleHitEvents(BattleRegistry registry) {
    var profile = registry.require(ReplayProfile.class);
    observed = new BattleRoute<>(registry, "observed");
    additionalTarget = new BattleSignal<>(profile, "additionalTarget");
  }

  interface ObservedHandler {
    void receive(Log l) throws IOException;
  }

  void observed(String sourceKey, Log l) throws IOException {
    var listener = this.observed.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        listener.handle.receive(l);
      }
  }

  interface AdditionalTargetHandler {
    int receive(Log l, int actor);
  }

  int additionalTarget(Log l, int actor) {
    var entries = this.additionalTarget.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        int value = listener.handle.receive(l, actor);
        if (value != 0) return value;
      }
    }
    return 0;
  }

  void hit(Log record) throws IOException {
    String owner = BattleCatalog.owner(record.name());
    observed(observed.owner(owner) != null ? owner : "legacy", record);
  }
}
