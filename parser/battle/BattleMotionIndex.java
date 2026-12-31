package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;

import java.util.*;

/** Motion evidence by controller serial with the original iteration order. */
final class BattleMotionIndex {
  final Map<Integer, Displacement> displacements = new LinkedHashMap<>();
  final Map<Integer, Motion> forced = new LinkedHashMap<>();
}
