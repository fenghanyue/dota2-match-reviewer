package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;

import java.io.IOException;

/**
 * Look up an observed resource. Initial position evidence, shape and expiry stay with the source.
 */
final class BattleLinearEvents {
  final BattleSignal<AttachedHandler> attached;
  final BattleSignal<StartingHandler> starting;
  final BattleSignal<StartedHandler> started;
  final BattleSignal<ResetPacketHandler> resetPacket;
  final BattleRoute<OpenHandler> open;
  final BattleRoute<StopHandler> stop;
  final BattleRoute<ClipHandler> clip;

  BattleLinearEvents(BattleRegistry registry) {
    var profile = registry.require(ReplayProfile.class);
    attached = new BattleSignal<>(profile, "attached");
    starting = new BattleSignal<>(profile, "starting");
    started = new BattleSignal<>(profile, "started");
    resetPacket = new BattleSignal<>(profile, "resetPacket");
    open = new BattleRoute<>(registry, "open");
    stop = new BattleRoute<>(registry, "stop");
    clip = new BattleRoute<>(registry, "clip");
  }

  interface AttachedHandler {
    boolean receive(Linear l) throws IOException;
  }

  boolean attached(Linear l) throws IOException {
    var entries = this.attached.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        if (listener.handle.receive(l)) return true;
      }
    }
    return false;
  }

  interface StartingHandler {
    void receive() throws IOException;
  }

  void starting() throws IOException {
    var entries = this.starting.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive();
      }
    }
  }

  interface StartedHandler {
    void receive() throws IOException;
  }

  void started() throws IOException {
    var entries = this.started.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive();
      }
    }
  }

  interface ResetPacketHandler {
    void receive();
  }

  void resetPacket() {
    var entries = this.resetPacket.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive();
      }
    }
  }

  interface OpenHandler {
    void receive(Linear l) throws IOException;
  }

  void open(String sourceKey, Linear l) throws IOException {
    var listener = this.open.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        listener.handle.receive(l);
      }
  }

  interface StopHandler {
    void receive(int h, Object[] row) throws IOException;
  }

  void stop(String sourceKey, int h, Object[] row) throws IOException {
    var listener = this.stop.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        listener.handle.receive(h, row);
      }
  }

  interface ClipHandler {
    void receive(Object[] f) throws IOException;
  }

  void clip(String sourceKey, Object[] f) throws IOException {
    var listener = this.clip.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        listener.handle.receive(f);
      }
  }

  String provider(String owner) {
    return open.owner(owner) != null ? owner : "legacy";
  }
}
