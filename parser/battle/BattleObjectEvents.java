package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;

import java.io.IOException;

/** Packet barriers for owners retaining entities or observations between frames. */
final class BattleObjectEvents {
  final BattleSignal<BeforeLinksHandler> beforeLinks;
  final BattleSignal<AfterLinksHandler> afterLinks;
  final BattleSignal<EndSerialHandler> endSerial;
  final BattleSignal<ClosedHandler> closed;
  final BattleSignal<BeforeModifiersHandler> beforeModifiers;
  final BattleSignal<AfterModifiersHandler> afterModifiers;
  final BattleSignal<BeforeStatesHandler> beforeStates;
  final BattleSignal<BeforeUnitsHandler> beforeUnits;
  final BattleSignal<PendingParticlesHandler> pendingParticles;
  final BattleSignal<BeforeSamplingHandler> beforeSampling;
  final BattleSignal<AfterSamplingHandler> afterSampling;
  final BattleSignal<ParticleRemovedHandler> particleRemoved;
  final BattleSignal<BeforeParticlesHandler> beforeParticles;
  final BattleSignal<AfterParticlesHandler> afterParticles;
  final BattleSignal<RegionsClosedHandler> regionsClosed;
  final BattleSignal<AfterMotionsHandler> afterMotions;
  final BattleSignal<TrackedHandler> tracked;
  final BattleSignal<VisibilityHandler> visibility;

  BattleObjectEvents(BattleRegistry registry) {
    var profile = registry.require(ReplayProfile.class);
    beforeLinks = new BattleSignal<>(profile, "beforeLinks");
    afterLinks = new BattleSignal<>(profile, "afterLinks");
    endSerial = new BattleSignal<>(profile, "endSerial");
    closed = new BattleSignal<>(profile, "closed");
    beforeModifiers = new BattleSignal<>(profile, "beforeModifiers");
    afterModifiers = new BattleSignal<>(profile, "afterModifiers");
    beforeStates = new BattleSignal<>(profile, "beforeStates");
    beforeUnits = new BattleSignal<>(profile, "beforeUnits");
    pendingParticles = new BattleSignal<>(profile, "pendingParticles");
    beforeSampling = new BattleSignal<>(profile, "beforeSampling");
    afterSampling = new BattleSignal<>(profile, "afterSampling");
    particleRemoved = new BattleSignal<>(profile, "particleRemoved");
    beforeParticles = new BattleSignal<>(profile, "beforeParticles");
    afterParticles = new BattleSignal<>(profile, "afterParticles");
    regionsClosed = new BattleSignal<>(profile, "regionsClosed");
    afterMotions = new BattleSignal<>(profile, "afterMotions");
    tracked = new BattleSignal<>(profile, "tracked");
    visibility = new BattleSignal<>(profile, "visibility");
  }

  interface BeforeLinksHandler {
    void receive(int tick) throws IOException;
  }

  void beforeLinks(int tick) throws IOException {
    var entries = this.beforeLinks.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive(tick);
      }
    }
  }

  interface AfterLinksHandler {
    void receive(int tick) throws IOException;
  }

  void afterLinks(int tick) throws IOException {
    var entries = this.afterLinks.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive(tick);
      }
    }
  }

  interface EndSerialHandler {
    void receive(int serial);
  }

  void endSerial(int serial) {
    var entries = this.endSerial.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive(serial);
      }
    }
  }

  interface ClosedHandler {
    void receive(int serial, Object[] link, int tick) throws IOException;
  }

  void closed(int serial, Object[] link, int tick) throws IOException {
    var entries = this.closed.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive(serial, link, tick);
      }
    }
  }

  interface BeforeModifiersHandler {
    void receive(int tick) throws IOException;
  }

  void beforeModifiers(int tick) throws IOException {
    var entries = this.beforeModifiers.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive(tick);
      }
    }
  }

  interface AfterModifiersHandler {
    void receive(int tick) throws IOException;
  }

  void afterModifiers(int tick) throws IOException {
    var entries = this.afterModifiers.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive(tick);
      }
    }
  }

  interface BeforeStatesHandler {
    void receive(int tick) throws IOException;
  }

  void beforeStates(int tick) throws IOException {
    var entries = this.beforeStates.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive(tick);
      }
    }
  }

  interface BeforeUnitsHandler {
    void receive(int tick) throws IOException;
  }

  void beforeUnits(int tick) throws IOException {
    var entries = this.beforeUnits.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive(tick);
      }
    }
  }

  interface PendingParticlesHandler {
    void receive(int tick) throws IOException;
  }

  void pendingParticles(int tick) throws IOException {
    var entries = this.pendingParticles.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive(tick);
      }
    }
  }

  interface BeforeSamplingHandler {
    void receive(int tick) throws IOException;
  }

  void beforeSampling(int tick) throws IOException {
    var entries = this.beforeSampling.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive(tick);
      }
    }
  }

  interface AfterSamplingHandler {
    void receive(int tick) throws IOException;
  }

  void afterSampling(int tick) throws IOException {
    var entries = this.afterSampling.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive(tick);
      }
    }
  }

  interface ParticleRemovedHandler {
    void receive(int id) throws IOException;
  }

  void particleRemoved(int id) throws IOException {
    var entries = this.particleRemoved.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive(id);
      }
    }
  }

  interface BeforeParticlesHandler {
    void receive(int tick) throws IOException;
  }

  void beforeParticles(int tick) throws IOException {
    var entries = this.beforeParticles.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive(tick);
      }
    }
  }

  interface AfterParticlesHandler {
    void receive(int tick) throws IOException;
  }

  void afterParticles(int tick) throws IOException {
    var entries = this.afterParticles.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive(tick);
      }
    }
  }

  interface RegionsClosedHandler {
    void receive(int tick) throws IOException;
  }

  void regionsClosed(int tick) throws IOException {
    var entries = this.regionsClosed.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive(tick);
      }
    }
  }

  interface AfterMotionsHandler {
    void receive(int tick) throws IOException;
  }

  void afterMotions(int tick) throws IOException {
    var entries = this.afterMotions.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive(tick);
      }
    }
  }

  interface TrackedHandler {
    void receive(int tick) throws IOException;
  }

  void tracked(int tick) throws IOException {
    var entries = this.tracked.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive(tick);
      }
    }
  }

  interface VisibilityHandler {
    void receive() throws IOException;
  }

  void visibility() throws IOException {
    var entries = this.visibility.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive();
      }
    }
  }
}
