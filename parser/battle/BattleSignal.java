package io.github.fenghanyue.dotareplay;

import java.util.*;

/**
 * Typed subscriptions. Sorting, allocation and duplicate checks occur only on installation.
 * Dispatch holds an immutable snapshot, even if the current event enables another source. Ordinal
 * is the replay schema's processing order, independent of the arrival order of actors.
 */
final class BattleSignal<T> {
  static final class Listener<T> {
    final String owner;
    final T handle;
    private final int ordinal;
    private final String event;
    private final ReplayProfile profile;

    Listener(String owner, int ordinal, T handle, ReplayProfile profile, String event) {
      this.owner = owner;
      this.ordinal = ordinal;
      this.handle = Objects.requireNonNull(handle);
      this.profile = profile;
      this.event = event;
    }

    ReplayProfile.Scope enter() {
      return profile.owner(owner, event, 1);
    }
  }

  private final ReplayProfile profile;
  private final String event;
  private List<Listener<T>> snapshot = Collections.emptyList();

  BattleSignal(ReplayProfile profile, String event) {
    this.profile = profile;
    this.event = event;
  }

  void on(String owner, int ordinal, T handle) {
    add(owner, ordinal, handle);
  }

  interface Subscription {
    void cancel();
  }

  // The token can remove only the listener that received it. An ongoing packet
  // keeps its ordered snapshot. The next dispatch sees any changes.
  Subscription subscribe(String owner, int ordinal, T handle) {
    var listener = add(owner, ordinal, handle);
    return () -> {
      if (!snapshot.contains(listener)) return;
      var remaining = new ArrayList<>(snapshot);
      remaining.remove(listener);
      snapshot = Collections.unmodifiableList(remaining);
    };
  }

  private Listener<T> add(String owner, int ordinal, T handle) {
    List<Listener<T>> next = new ArrayList<>(snapshot);
    int i = 0;
    for (; i < next.size(); i++) {
      Listener<T> existing = next.get(i);
      if (existing.ordinal > ordinal) break;
      if (existing.ordinal == ordinal) {
        int result = existing.owner.compareTo(owner);
        if (result == 0)
          throw new IllegalStateException(
              "Duplicate subscription " + owner + " " + event + " " + ordinal);
        if (result > 0) break;
      }
    }
    var listener = new Listener<>(owner, ordinal, handle, profile, event);
    next.add(i, listener);
    snapshot = Collections.unmodifiableList(next);
    return listener;
  }

  List<Listener<T>> listeners() {
    return snapshot;
  }
}
