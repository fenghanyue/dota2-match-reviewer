package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;

import java.io.IOException;

/** Each controller owns its admission, target policy, observations and termination. */
final class BattleControllerEvents {
  final BattleRoute<DisplacedHandler> displaced;
  final BattleRoute<EndedHandler> ended;
  final BattleSignal<SampledHandler> sampled;

  BattleControllerEvents(BattleRegistry registry) {
    var profile = registry.require(ReplayProfile.class);
    displaced = new BattleRoute<>(registry, "displaced");
    ended = new BattleRoute<>(registry, "ended");
    sampled = new BattleSignal<>(profile, "sampled");
  }

  interface DisplacedHandler {
    boolean receive(Displacement d) throws IOException;
  }

  boolean displaced(String sourceKey, Displacement d) throws IOException {
    var listener = this.displaced.key(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        return listener.handle.receive(d);
      }
    return true;
  }

  interface EndedHandler {
    boolean receive(int serial, Motion m, int tick) throws IOException;
  }

  boolean ended(String sourceKey, int serial, Motion m, int tick) throws IOException {
    var listener = this.ended.key(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        return listener.handle.receive(serial, m, tick);
      }
    return true;
  }

  interface SampledHandler {
    void receive();
  }

  void sampled() {
    var entries = this.sampled.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive();
      }
    }
  }
}
