package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;

import java.util.*;
import skadistats.clarity.model.*;

/** Visible units and final snapshots keyed by full entity handles. */
final class BattleUnitIndex {
  final Map<Integer, Entity> objectives = new LinkedHashMap<>();
  final Map<Integer, Integer> objectiveHealth = new HashMap<>();
}
