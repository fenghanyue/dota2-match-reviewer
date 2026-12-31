package io.github.fenghanyue.dotareplay;

import java.util.*;

/** Append-only flags, transitions and replica rows, kept in original order. */
final class BattleMarkers {
  final List<Object[]> heroMarks = new ArrayList<>(), swaps = new ArrayList<>();
  final Set<Integer> flashes = new HashSet<>();
  final List<Object[]> replicas = new ArrayList<>(), phases = new ArrayList<>();
}
