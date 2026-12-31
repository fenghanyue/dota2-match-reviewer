package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;

import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;

/** Deliver observed button changes, removals and checks to the channel source. */
final class BattleChannelEvents {
  final BattleRoute<ChannelStartHandler> channelStart;
  final BattleRoute<CloseHandler> close;
  final BattleRoute<OngoingHandler> ongoing;
  final BattleRoute<ModeHandler> mode;
  final BattleChannelIndex channelRows;
  final BattleSignal<AfterButtonsHandler> afterButtons;
  final BattleRoute<CandidateHandler> candidate;
  final BattleRoute<IntervalHandler> interval;

  BattleChannelEvents(BattleRegistry registry) {
    var profile = registry.require(ReplayProfile.class);
    channelStart = new BattleRoute<>(registry, "channelStart");
    close = new BattleRoute<>(registry, "close");
    ongoing = new BattleRoute<>(registry, "ongoing");
    mode = new BattleRoute<>(registry, "mode");
    channelRows = registry.require(BattleChannelIndex.class);
    afterButtons = new BattleSignal<>(profile, "afterButtons");
    candidate = new BattleRoute<>(registry, "candidate");
    interval = new BattleRoute<>(registry, "interval");
  }

  interface ChannelStartHandler {
    void receive(Entity button, int id, int tick, String k) throws IOException;
  }

  void channelStart(String sourceKey, Entity button, int id, int tick, String k)
      throws IOException {
    var listener = this.channelStart.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        listener.handle.receive(button, id, tick, k);
      }
  }

  interface CloseHandler {
    void receive(int handle, Channel ch) throws IOException;
  }

  void close(String sourceKey, int handle, Channel ch) throws IOException {
    var listener = this.close.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        listener.handle.receive(handle, ch);
      }
  }

  interface OngoingHandler {
    void receive(int id, Channel ch) throws IOException;
  }

  void ongoing(String sourceKey, int id, Channel ch) throws IOException {
    var listener = this.ongoing.key(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        listener.handle.receive(id, ch);
      }
  }

  interface ModeHandler {
    void receive(int handle, int source, int j, int tick, String k, Entity button)
        throws IOException;
  }

  void mode(String sourceKey, int handle, int source, int j, int tick, String k, Entity button)
      throws IOException {
    var listener = this.mode.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        listener.handle.receive(handle, source, j, tick, k, button);
      }
  }

  String owner(String key) {
    String source = BattleCatalog.owner(key);
    return channelStart.owner(source) != null ? source : "legacy";
  }

  void channelEnd(int id) throws IOException {
    Channel ch = channelRows.openChannels.remove(id);
    if (ch != null) close(owner(ch.cast().key()), id, ch);
  }

  interface AfterButtonsHandler {
    void receive();
  }

  void afterButtons() {
    var entries = this.afterButtons.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive();
      }
    }
  }

  interface CandidateHandler {
    void receive(int i, Object[] c, String skill);
  }

  void candidate(String sourceKey, int i, Object[] c, String skill) {
    var listener = this.candidate.key(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        listener.handle.receive(i, c, skill);
      }
  }

  interface IntervalHandler {
    void receive(Object[] e, String k, Set<Integer> measured) throws IOException;
  }

  void interval(String sourceKey, Object[] e, String k, Set<Integer> measured) throws IOException {
    var listener = this.interval.key(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        listener.handle.receive(e, k, measured);
      }
  }

  void observed(BattleJournal journal, List<Object> events, BattleRules rules) throws IOException {
    Set<Integer> measured = new HashSet<>();
    for (Object[] h : journal.channels) measured.add((int) h[2]);
    Map<Integer, String> keys = new HashMap<>();
    for (var pair : journal.names.entrySet())
      if (rules.statusChannel(pair.getKey())) keys.put(pair.getValue(), pair.getKey());
    if (keys.isEmpty()) return;
    for (int i = 0; i < journal.casts.size(); i++) {
      Object[] c = journal.casts.get(i);
      String key = keys.get((int) c[1]);
      if (key != null) candidate(key, i, c, key);
    }
    for (Object value : events) {
      Object[] e = (Object[]) value;
      if (e[9] instanceof String k && rules.statusChannel(k)) interval(k, e, k, measured);
    }
  }
}
