package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.io.IOException;
import skadistats.clarity.model.*;

/** Verified combat log deliveries. Returned evidence is recorded in the original packet order. */
final class BattleReleases {
  final BattleRoute<AcceptedHandler> accepted;
  final BattleRoute<OriginHandler> origin;
  final BattleRoute<ObserveHandler> observe;
  final BattleRoute<FlagsHandler> flags;

  BattleReleases(BattleRegistry registry) {
    accepted = new BattleRoute<>(registry, "accepted");
    origin = new BattleRoute<>(registry, "origin");
    observe = new BattleRoute<>(registry, "observe");
    flags = new BattleRoute<>(registry, "flags");
    casts = new BattleRoute<>(registry, "release");
    hints = new BattleRoute<>(registry, "orderHint");
  }

  interface AcceptedHandler {
    void receive(Cast c, Log l, Entity unit, int target, Point at) throws IOException;
  }

  void accepted(String sourceKey, Cast c, Log l, Entity unit, int target, Point at)
      throws IOException {
    var listener = this.accepted.key(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        listener.handle.receive(c, l, unit, target, at);
      }
  }

  interface OriginHandler {
    Point receive(Log l, int actor, int source, int flags, int ability, Point start);
  }

  Point origin(
      String sourceKey, Log l, int actor, int source, int flags, int ability, Point start) {
    var listener = this.origin.key(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        return listener.handle.receive(l, actor, source, flags, ability, start);
      }
    return start;
  }

  interface ObserveHandler {
    Point receive(Cast c, Log l, Entity unit, Point start) throws IOException;
  }

  Point observe(String sourceKey, Cast c, Log l, Entity unit, Point start) throws IOException {
    var listener = this.observe.key(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        return listener.handle.receive(c, l, unit, start);
      }
    return start;
  }

  interface FlagsHandler {
    int receive(Log l);
  }

  int flags(String sourceKey, Log l) {
    var listener = this.flags.key(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        return listener.handle.receive(l);
      }
    return 0;
  }

  interface Hint {
    boolean accept(Order order, int count, boolean queued);
  }

  private final BattleRoute<Hint> hints;

  boolean pending(Order order, int count, boolean queued) {
    var subscriber = hints.key(order.key());
    if (subscriber == null) subscriber = hints.owner("legacy");
    try (var timing = subscriber.enter()) {
      return subscriber.handle.accept(order, count, queued);
    }
  }

  interface Delivery {
    void cast(Log log, int time) throws IOException;
  }

  private final BattleRoute<Delivery> casts;

  void cast(Log log, int time) throws IOException {
    var subscriber = casts.key(log.name());
    if (subscriber == null) subscriber = casts.owner("legacy");
    try (var timing = subscriber.enter()) {
      subscriber.handle.cast(log, time);
    }
  }

  void register(String source, Delivery delivery, Hint hint) {
    casts.on(source, delivery);
    hints.on(source, hint);
  }
}
