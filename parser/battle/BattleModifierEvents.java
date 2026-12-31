package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;

import java.io.IOException;
import skadistats.clarity.model.*;

/** Consumer order is fixed at installation. A handled effect is not re-recorded by the carrier. */
final class BattleModifierEvents {
  final BattleSignal<ConsumeHandler> consume;
  final BattleRoute<MoveHandler> move;
  final BattleRoute<CarrierHandler> carrier;
  final BattleRoute<UnitHandler> unit;

  BattleModifierEvents(BattleRegistry registry) {
    var profile = registry.require(ReplayProfile.class);
    consume = new BattleSignal<>(profile, "consume");
    move = new BattleRoute<>(registry, "move");
    carrier = new BattleRoute<>(registry, "carrier");
    unit = new BattleRoute<>(registry, "unit");
  }

  interface ConsumeHandler {
    boolean receive(Modifier m, int tick, int j) throws IOException;
  }

  boolean consume(Modifier m, int tick, int j) throws IOException {
    var entries = this.consume.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        if (listener.handle.receive(m, tick, j)) return true;
      }
    }
    return false;
  }

  interface MoveHandler {
    void receive(Modifier m, int tick, int j, Cast c) throws IOException;
  }

  void move(String sourceKey, Modifier m, int tick, int j, Cast c) throws IOException {
    var listener = this.move.key(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        listener.handle.receive(m, tick, j, c);
      }
  }

  interface CarrierHandler {
    void receive(Modifier m, int tick, int j, Cast c, String ability) throws IOException;
  }

  void carrier(String sourceKey, Modifier m, int tick, int j, Cast c, String ability)
      throws IOException {
    var listener = this.carrier.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        listener.handle.receive(m, tick, j, c, ability);
      }
  }

  interface UnitHandler {
    void receive(Modifier m, int tick, Cast c, Entity parent, String unit) throws IOException;
  }

  void unit(String sourceKey, Modifier m, int tick, Cast c, Entity parent, String unit)
      throws IOException {
    var listener = this.unit.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        listener.handle.receive(m, tick, c, parent, unit);
      }
  }

  String known(String owner) {
    return owner != null && carrier.owner(owner) != null ? owner : "legacy";
  }
}
