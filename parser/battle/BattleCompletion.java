package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;

import java.io.IOException;
import java.util.*;

/** Flush active observations once in wire order. No source can publish a second copy of a field. */
final class BattleCompletion {
  final BattleSignal<OpenBeforeChannelsHandler> openBeforeChannels;
  final BattleSignal<OpenBeforeAreasHandler> openBeforeAreas;
  final BattleSignal<OpenAfterFlightsHandler> openAfterFlights;
  final BattleSignal<OriginsHandler> origins;
  final BattleSignal<TransitionsHandler> transitions;
  final BattleSignal<EarlyStatusesHandler> earlyStatuses;
  final BattleSignal<LateStatusesHandler> lateStatuses;
  final BattleSignal<UnitRowsHandler> unitRows;
  final BattleSignal<LastRowsHandler> lastRows;
  final BattleSignal<OpenAfterInnatesHandler> openAfterInnates;
  final BattleSignal<BeforeConnectionsHandler> beforeConnections;
  final BattleSignal<TargetRowsHandler> targetRows;
  final BattleSignal<ObservedMarksHandler> observedMarks;
  final BattleSignal<DiagnosticHandler> diagnostic;
  final BattleSignal<LastTrackedHandler> lastTracked;
  final BattleSignal<VisibilityHandler> visibility;

  BattleCompletion(BattleRegistry registry) {
    var profile = registry.require(ReplayProfile.class);
    openBeforeChannels = new BattleSignal<>(profile, "openBeforeChannels");
    openBeforeAreas = new BattleSignal<>(profile, "openBeforeAreas");
    openAfterFlights = new BattleSignal<>(profile, "openAfterFlights");
    origins = new BattleSignal<>(profile, "origins");
    transitions = new BattleSignal<>(profile, "transitions");
    earlyStatuses = new BattleSignal<>(profile, "earlyStatuses");
    lateStatuses = new BattleSignal<>(profile, "lateStatuses");
    unitRows = new BattleSignal<>(profile, "unitRows");
    lastRows = new BattleSignal<>(profile, "lastRows");
    openAfterInnates = new BattleSignal<>(profile, "openAfterInnates");
    beforeConnections = new BattleSignal<>(profile, "beforeConnections");
    targetRows = new BattleSignal<>(profile, "targetRows");
    observedMarks = new BattleSignal<>(profile, "observedMarks");
    diagnostic = new BattleSignal<>(profile, "diagnostic");
    lastTracked = new BattleSignal<>(profile, "lastTracked");
    visibility = new BattleSignal<>(profile, "visibility");
  }

  interface OpenBeforeChannelsHandler {
    void receive() throws IOException;
  }

  void openBeforeChannels() throws IOException {
    var entries = this.openBeforeChannels.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive();
      }
    }
  }

  interface OpenBeforeAreasHandler {
    void receive() throws IOException;
  }

  void openBeforeAreas() throws IOException {
    var entries = this.openBeforeAreas.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive();
      }
    }
  }

  interface OpenAfterFlightsHandler {
    void receive() throws IOException;
  }

  void openAfterFlights() throws IOException {
    var entries = this.openAfterFlights.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive();
      }
    }
  }

  interface OriginsHandler {
    void receive(Map<String, Object> out) throws IOException;
  }

  void origins(Map<String, Object> out) throws IOException {
    var entries = this.origins.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive(out);
      }
    }
  }

  interface TransitionsHandler {
    void receive(Map<String, Object> out) throws IOException;
  }

  void transitions(Map<String, Object> out) throws IOException {
    var entries = this.transitions.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive(out);
      }
    }
  }

  interface EarlyStatusesHandler {
    void receive(Map<String, Object> out) throws IOException;
  }

  void earlyStatuses(Map<String, Object> out) throws IOException {
    var entries = this.earlyStatuses.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive(out);
      }
    }
  }

  interface LateStatusesHandler {
    void receive(Map<String, Object> out) throws IOException;
  }

  void lateStatuses(Map<String, Object> out) throws IOException {
    var entries = this.lateStatuses.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive(out);
      }
    }
  }

  interface UnitRowsHandler {
    void receive(Map<String, Object> out) throws IOException;
  }

  void unitRows(Map<String, Object> out) throws IOException {
    var entries = this.unitRows.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive(out);
      }
    }
  }

  interface LastRowsHandler {
    void receive(Map<String, Object> out) throws IOException;
  }

  void lastRows(Map<String, Object> out) throws IOException {
    var entries = this.lastRows.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive(out);
      }
    }
  }

  interface OpenAfterInnatesHandler {
    void receive() throws IOException;
  }

  void openAfterInnates() throws IOException {
    var entries = this.openAfterInnates.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive();
      }
    }
  }

  interface BeforeConnectionsHandler {
    void receive(Map<String, Object> out) throws IOException;
  }

  void beforeConnections(Map<String, Object> out) throws IOException {
    var entries = this.beforeConnections.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive(out);
      }
    }
  }

  interface TargetRowsHandler {
    void receive(Map<String, Object> out) throws IOException;
  }

  void targetRows(Map<String, Object> out) throws IOException {
    var entries = this.targetRows.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive(out);
      }
    }
  }

  interface ObservedMarksHandler {
    void receive(Map<String, Object> out) throws IOException;
  }

  void observedMarks(Map<String, Object> out) throws IOException {
    var entries = this.observedMarks.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive(out);
      }
    }
  }

  interface DiagnosticHandler {
    void receive(Map<String, Object> audit) throws IOException;
  }

  void diagnostic(Map<String, Object> audit) throws IOException {
    var entries = this.diagnostic.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive(audit);
      }
    }
  }

  interface LastTrackedHandler {
    void receive() throws IOException;
  }

  void lastTracked() throws IOException {
    var entries = this.lastTracked.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive();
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
