package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;

import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.wire.dota.common.proto.DOTAModifiers.CDOTAModifierBuffTableEntry;

/** Modifier indices, deletions, births and raw button changes in the current snapshot. */
final class BattleStatusInput {
  // A modifier resource can describe several abilities. Keep the original protobuf
  // until all consumers of this packet can resolve the full ability handle.
  private record Endpoint(String name, CDOTAModifierBuffTableEntry entry) {}

  private final List<Endpoint> endpoints = new ArrayList<>();

  void recordEndpoint(String name, CDOTAModifierBuffTableEntry entry) {
    if (name != null && entry != null && entry.hasVEnd() && entry.hasAbility())
      endpoints.add(new Endpoint(name, entry));
  }

  CDOTAModifierBuffTableEntry endpoint(String name, int ability) {
    for (int i = endpoints.size() - 1; i >= 0; i--) {
      Endpoint row = endpoints.get(i);
      if (row.entry().getAbility() == ability && row.name().equals(name)) return row.entry();
    }
    return null;
  }

  void clearEndpoints() {
    endpoints.clear();
  }

  final Map<Integer, Modifier> modifiers = new HashMap<>();
  final List<Modifier> pendingMods = new ArrayList<>();
  final Set<Integer> endedMods = new HashSet<>(), deleted = new HashSet<>();
  final Map<Integer, Point> removedThinkers = new HashMap<>();
  final Set<Integer> newUnits = new LinkedHashSet<>();
  final Map<Integer, Entity> channelChanges = new LinkedHashMap<>();
  final Map<DTClass, ButtonFields> buttonFields = new IdentityHashMap<>();
}
