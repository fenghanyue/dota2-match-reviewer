package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;

import java.util.*;
import skadistats.clarity.model.*;

/** Modifier indices, deletions, births and raw button changes in the current snapshot. */
final class BattleStatusInput {
  final Map<Integer, Modifier> modifiers = new HashMap<>();
  final List<Modifier> pendingMods = new ArrayList<>();
  final Set<Integer> endedMods = new HashSet<>(), deleted = new HashSet<>();
  final Map<Integer, Point> removedThinkers = new HashMap<>();
  final Set<Integer> newUnits = new LinkedHashSet<>();
  final Map<Integer, Entity> channelChanges = new LinkedHashMap<>();
  final Map<DTClass, ButtonFields> buttonFields = new IdentityHashMap<>();
}
