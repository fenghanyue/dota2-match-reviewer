package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;

import java.io.IOException;
import skadistats.clarity.model.*;
import skadistats.clarity.wire.dota.common.proto.DOTAModifiers.CDOTAModifierBuffTableEntry;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;

/** Raw birth, visibility, controller, owner and model evidence are independent of the roster. */
final class BattleCopyEvents {
  final BattleSignal<TableHandler> table;
  final BattleRoute<AnnotateHandler> annotate;
  final BattleRoute<PhaseEndHandler> phaseEnd;
  final BattleSignal<BeginHandler> begin;
  final BattleSignal<SelfHandler> self;
  final BattleSignal<ReflectionHandler> reflection;
  final BattleSignal<OriginalHandler> original;
  final BattleSignal<ExplicitHandler> explicit;
  final BattleSignal<ImplicitHandler> implicit;
  final BattleRoute<AssignedHandler> assigned;
  final BattleRoute<RecordHandler> record;

  BattleCopyEvents(BattleRegistry registry) {
    var profile = registry.require(ReplayProfile.class);
    table = new BattleSignal<>(profile, "table");
    annotate = new BattleRoute<>(registry, "annotate");
    phaseEnd = new BattleRoute<>(registry, "phaseEnd");
    begin = new BattleSignal<>(profile, "begin");
    self = new BattleSignal<>(profile, "self");
    reflection = new BattleSignal<>(profile, "reflection");
    original = new BattleSignal<>(profile, "original");
    explicit = new BattleSignal<>(profile, "explicit");
    implicit = new BattleSignal<>(profile, "implicit");
    assigned = new BattleRoute<>(registry, "assigned");
    record = new BattleRoute<>(registry, "record");
  }

  interface TableHandler {
    boolean receive(String k, CDOTAModifierBuffTableEntry entry);
  }

  boolean table(String k, CDOTAModifierBuffTableEntry entry) {
    var entries = this.table.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        if (listener.handle.receive(k, entry)) return true;
      }
    }
    return false;
  }

  interface AnnotateHandler {
    void receive(String k, CDOTAModifierBuffTableEntry entry);
  }

  void annotate(String sourceKey, String k, CDOTAModifierBuffTableEntry entry) {
    var listener = this.annotate.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        listener.handle.receive(k, entry);
      }
  }

  interface PhaseEndHandler {
    boolean receive(Object[] row, int end, boolean closing) throws IOException;
  }

  boolean phaseEnd(String sourceKey, Object[] row, int end, boolean closing) throws IOException {
    var listener = this.phaseEnd.key(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        return listener.handle.receive(row, end, closing);
      }
    return true;
  }

  interface BeginHandler {
    void receive(int tick) throws IOException;
  }

  void begin(int tick) throws IOException {
    var entries = this.begin.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive(tick);
      }
    }
  }

  interface SelfHandler {
    boolean receive(int slot);
  }

  boolean self(int slot) {
    var entries = this.self.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        if (listener.handle.receive(slot)) return true;
      }
    }
    return false;
  }

  interface ReflectionHandler {
    boolean receive(int source);
  }

  boolean reflection(int source) {
    var entries = this.reflection.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        if (listener.handle.receive(source)) return true;
      }
    }
    return false;
  }

  interface OriginalHandler {
    boolean receive(Birth b, Entity unit) throws IOException;
  }

  boolean original(Birth b, Entity unit) throws IOException {
    var entries = this.original.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        if (listener.handle.receive(b, unit)) return true;
      }
    }
    return false;
  }

  interface ExplicitHandler {
    String receive(int actor, int model, int owner, Birth b, Entity unit);
  }

  String explicit(int actor, int model, int owner, Birth b, Entity unit) {
    var entries = this.explicit.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        String value = listener.handle.receive(actor, model, owner, b, unit);
        if (value != null) return value;
      }
    }
    return null;
  }

  interface ImplicitHandler {
    boolean receive(int actor, int model, int owner);
  }

  boolean implicit(int actor, int model, int owner) {
    var entries = this.implicit.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        if (listener.handle.receive(actor, model, owner)) return true;
      }
    }
    return false;
  }

  interface AssignedHandler {
    String receive(int actor, String skill, Birth b, Entity unit);
  }

  String assigned(String sourceKey, int actor, String skill, Birth b, Entity unit) {
    var listener = this.assigned.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        return listener.handle.receive(actor, skill, b, unit);
      }
    return skill;
  }

  interface RecordHandler {
    void receive(int actor, int model, int owner, String skill, Entity unit, int tick, Birth b)
        throws IOException;
  }

  void record(
      String sourceKey,
      int actor,
      int model,
      int owner,
      String skill,
      Entity unit,
      int tick,
      Birth b)
      throws IOException {
    var listener = this.record.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        listener.handle.receive(actor, model, owner, skill, unit, tick, b);
      }
  }

  boolean running() {
    return !begin.listeners().isEmpty() || !reflection.listeners().isEmpty();
  }
}
