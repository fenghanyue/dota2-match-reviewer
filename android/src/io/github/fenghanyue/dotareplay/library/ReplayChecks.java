package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayJson.*;

import java.io.IOException;
import java.util.TreeMap;

/** Streaming file-wide budgets and forward references. No decoded rows are retained. */
final class ReplayChecks {

  private int facts, points, maxPlayer = -1, maxName = -1, maxCast = -1;
  // A replay may give the duration and dictionaries after the rows they bound.
  // Preserve validation priority independently of the JSON field order.
  private final TreeMap<Integer, End> ends = new TreeMap<>();

  private static final class End {
    final String label;
    int value;

    End(String label, int value) {
      this.label = label;
      this.value = value;
    }
  }

  boolean tooManyFacts() {
    return ++facts > 350000;
  }

  boolean tooManyPoints() {
    return ++points > 2600000;
  }

  void player(int value) {
    maxPlayer = Math.max(maxPlayer, value);
  }

  void name(int value) {
    maxName = Math.max(maxName, value);
  }

  void cast(int value) {
    maxCast = Math.max(maxCast, value);
  }

  void through(int priority, String label, int value) {
    End end = ends.get(priority);
    if (end == null) ends.put(priority, new End(label, value));
    else {
      if (!label.equals(end.label))
        throw new IllegalArgumentException("conflicting duration label");
      end.value = Math.max(end.value, value);
    }
  }

  void checkDuration(double duration) throws IOException {
    long limit = Math.round(duration * 1000) + 1;
    for (End end : ends.values()) if (end.value > limit) throw invalid(end.label);
  }

  void checkReferences(int players, int names, int casts) throws IOException {
    if (maxName >= names || maxCast >= casts || maxPlayer >= players)
      throw invalid("battle references");
  }
}
