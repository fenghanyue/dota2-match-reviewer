package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.util.*;

/** Ordered commands, pending points and raw button transitions. */
final class BattleCommands {
  final Deque<Order> orders = new ArrayDeque<>();
  final Order[] pendingAim = new Order[10];
  final Map<Integer, Integer> autoOrders = new LinkedHashMap<>();
  final Set<Integer> autoChanges = new HashSet<>();
  final Map<Integer, Integer> consumedOrders = new HashMap<>();
}
