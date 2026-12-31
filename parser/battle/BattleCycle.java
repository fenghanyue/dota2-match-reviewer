package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;

import java.io.IOException;

/**
 * Ordered lifecycle boundaries between packet decode and output. Each action subscribes only while
 * relevant.
 */
final class BattleCycle {
  final BattleRoute<Runnable> selected;
  final BattleSignal<ResetHandler> reset;
  final BattleSignal<OpeningHandler> opening;
  final BattleSignal<BeforeLogsHandler> beforeLogs;
  final BattleSignal<AfterLogsHandler> afterLogs;
  final BattleSignal<BeforeActionsHandler> beforeActions;
  final BattleSignal<AfterActionsHandler> afterActions;
  final BattleSignal<PositionsRecordedHandler> positionsRecorded;
  final BattleSignal<OpeningSlotsHandler> openingSlots;
  final BattleRoute<RetireHandler> retire;
  final BattleSignal<BeforeCopiesHandler> beforeCopies;
  final BattleSignal<AfterChannelsHandler> afterChannels;
  final BattleSignal<BeforePositionsHandler> beforePositions;

  BattleCycle(BattleRegistry registry) {
    var profile = registry.require(ReplayProfile.class);
    selected = new BattleRoute<>(registry, "selected");
    reset = new BattleSignal<>(profile, "reset");
    opening = new BattleSignal<>(profile, "opening");
    beforeLogs = new BattleSignal<>(profile, "beforeLogs");
    afterLogs = new BattleSignal<>(profile, "afterLogs");
    beforeActions = new BattleSignal<>(profile, "beforeActions");
    afterActions = new BattleSignal<>(profile, "afterActions");
    positionsRecorded = new BattleSignal<>(profile, "positionsRecorded");
    openingSlots = new BattleSignal<>(profile, "openingSlots");
    retire = new BattleRoute<>(registry, "retire");
    beforeCopies = new BattleSignal<>(profile, "beforeCopies");
    afterChannels = new BattleSignal<>(profile, "afterChannels");
    beforePositions = new BattleSignal<>(profile, "beforePositions");
  }

  void selected(String hero) {
    var listener = selected.owner(hero);
    if (listener != null)
      try (var timing = listener.enter()) {
        listener.handle.run();
      }
  }

  interface ResetHandler {
    void receive();
  }

  void reset() {
    var entries = this.reset.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive();
      }
    }
  }

  interface OpeningHandler {
    void receive(int t, int pickedUp, boolean synthetic) throws IOException;
  }

  void opening(int t, int pickedUp, boolean synthetic) throws IOException {
    var entries = this.opening.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive(t, pickedUp, synthetic);
      }
    }
  }

  interface BeforeLogsHandler {
    void receive(int t) throws IOException;
  }

  void beforeLogs(int t) throws IOException {
    var entries = this.beforeLogs.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive(t);
      }
    }
  }

  interface AfterLogsHandler {
    void receive(int t, boolean synthetic) throws IOException;
  }

  void afterLogs(int t, boolean synthetic) throws IOException {
    var entries = this.afterLogs.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive(t, synthetic);
      }
    }
  }

  interface BeforeActionsHandler {
    void receive(int tick) throws IOException;
  }

  void beforeActions(int tick) throws IOException {
    var entries = this.beforeActions.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive(tick);
      }
    }
  }

  interface AfterActionsHandler {
    void receive(int tick) throws IOException;
  }

  void afterActions(int tick) throws IOException {
    var entries = this.afterActions.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive(tick);
      }
    }
  }

  interface PositionsRecordedHandler {
    void receive(int t) throws IOException;
  }

  void positionsRecorded(int t) throws IOException {
    var entries = this.positionsRecorded.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive(t);
      }
    }
  }

  interface OpeningSlotsHandler {
    void receive(int t);
  }

  void openingSlots(int t) {
    var entries = this.openingSlots.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive(t);
      }
    }
  }

  interface RetireHandler {
    void receive(int old);
  }

  void retire(String sourceKey, int old) {
    var listener = this.retire.key(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        listener.handle.receive(old);
      }
  }

  interface BeforeCopiesHandler {
    void receive(int t) throws IOException;
  }

  void beforeCopies(int t) throws IOException {
    var entries = this.beforeCopies.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive(t);
      }
    }
  }

  interface AfterChannelsHandler {
    void receive();
  }

  void afterChannels() {
    var entries = this.afterChannels.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive();
      }
    }
  }

  interface BeforePositionsHandler {
    void receive(boolean synthetic) throws IOException;
  }

  void beforePositions(boolean synthetic) throws IOException {
    var entries = this.beforePositions.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive(synthetic);
      }
    }
  }
}
