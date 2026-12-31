package io.github.fenghanyue.dotareplay;

import java.util.*;

final class SilencerPermanent {

  static void record(Map<String, Integer> result, int stacks) {
    if (stacks > 0) result.put("int_stolen", stacks);
  }
}
