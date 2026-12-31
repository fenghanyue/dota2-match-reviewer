package io.github.fenghanyue.dotareplay;

import java.util.*;

final class PudgePermanent {

  static void record(Map<String, Integer> result, int stacks) {
    if (stacks > 0) result.put("flesh_heap", stacks);
  }
}
