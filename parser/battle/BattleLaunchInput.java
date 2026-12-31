package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;

import java.util.*;

/** Raw projectile packets, including location launches and deletion messages. */
final class BattleLaunchInput {
  final List<Launch> launches = new ArrayList<>();
  final List<Linear> starts = new ArrayList<>();
  final Set<Integer> stops = new HashSet<>();
  final Map<Integer, Boolean> dodges = new HashMap<>();
}
