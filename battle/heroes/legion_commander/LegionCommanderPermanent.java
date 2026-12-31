package io.github.fenghanyue.dotareplay;

import java.util.*;

final class LegionCommanderPermanent {

  static void record(Map<String, Integer> result, int stacks) {
    if (stacks > 0) result.put("duel_damage", stacks);
  }
}
