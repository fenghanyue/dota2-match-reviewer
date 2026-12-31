package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import java.io.IOException;
import skadistats.clarity.wire.shared.demo.proto.DemoUserMessages.CUserMsg_ParticleManager;

/**
 * Dispatch native particle packets and control points by resource before resolving ability
 * evidence.
 */
final class BattleParticleEvents {
  final BattleRoute<CreateHandler> create;
  final BattleSignal<ExistingHandler> existing;
  final BattleSignal<ObservedHandler> observed;
  final BattleRoute<ControlHandler> control;
  final BattleSignal<ArrivalsHandler> arrivals;
  final BattleRoute<DestroyHandler> destroy;
  final BattleRoute<ClippedHandler> clipped;
  final BattleRoute<PulseHandler> pulse;
  final BattleRoute<AdvanceHandler> advance;

  BattleParticleEvents(BattleRegistry registry) {
    var profile = registry.require(ReplayProfile.class);
    create = new BattleRoute<>(registry, "create");
    existing = new BattleSignal<>(profile, "existing");
    observed = new BattleSignal<>(profile, "observed");
    control = new BattleRoute<>(registry, "control");
    arrivals = new BattleSignal<>(profile, "arrivals");
    destroy = new BattleRoute<>(registry, "destroy");
    clipped = new BattleRoute<>(registry, "clipped");
    pulse = new BattleRoute<>(registry, "pulse");
    advance = new BattleRoute<>(registry, "advance");
  }

  interface CreateHandler {
    boolean receive(String res, int id, CUserMsg_ParticleManager m);
  }

  boolean create(String sourceKey, String res, int id, CUserMsg_ParticleManager m) {
    var listener = this.create.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        return listener.handle.receive(res, id, m);
      }
    return false;
  }

  interface ExistingHandler {
    boolean receive(int id, CUserMsg_ParticleManager m);
  }

  boolean existing(int id, CUserMsg_ParticleManager m) {
    var entries = this.existing.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        if (listener.handle.receive(id, m)) return true;
      }
    }
    return false;
  }

  interface ObservedHandler {
    void receive(int id, CUserMsg_ParticleManager m);
  }

  void observed(int id, CUserMsg_ParticleManager m) {
    var entries = this.observed.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive(id, m);
      }
    }
  }

  interface ControlHandler {
    void receive(Particle p, CUserMsg_ParticleManager m);
  }

  void control(String sourceKey, Particle p, CUserMsg_ParticleManager m) {
    var listener = this.control.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        listener.handle.receive(p, m);
      }
  }

  String provider(String name) {
    String id = BattleProviders.particleSource(name);
    if (id == null) id = BattleCatalog.owner(BattleProviders.pulse(name));
    if (id == null) id = BattleProviders.resourceOwner(name);
    if (id == null) id = BattleCatalog.owner(name);
    return control.owner(id) != null ? id : "legacy";
  }

  interface ArrivalsHandler {
    void receive() throws IOException;
  }

  void arrivals() throws IOException {
    var entries = this.arrivals.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive();
      }
    }
  }

  interface DestroyHandler {
    void receive(int id, Particle p) throws IOException;
  }

  void destroy(String sourceKey, int id, Particle p) throws IOException {
    var listener = this.destroy.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        listener.handle.receive(id, p);
      }
  }

  interface ClippedHandler {
    void receive(int id, Particle p) throws IOException;
  }

  void clipped(String sourceKey, int id, Particle p) throws IOException {
    var listener = this.clipped.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        listener.handle.receive(id, p);
      }
  }

  interface PulseHandler {
    void receive(Particle p, String skill) throws IOException;
  }

  void pulse(String sourceKey, Particle p, String skill) throws IOException {
    var listener = this.pulse.key(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        listener.handle.receive(p, skill);
      }
  }

  interface AdvanceHandler {
    boolean receive(int id, Particle p, int tick) throws IOException;
  }

  boolean advance(String sourceKey, int id, Particle p, int tick) throws IOException {
    var listener = this.advance.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        return listener.handle.receive(id, p, tick);
      }
    return true;
  }

  String identified(String key) {
    String id = BattleCatalog.owner(key);
    return advance.owner(id) != null ? id : "legacy";
  }
}
