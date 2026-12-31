package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;

import java.util.*;

/** Observed status and movement timestamps, indexed by table serial or source stamp. */
final class BattleIntervals {
  final Map<Integer, Object[]> heroEffects = new HashMap<>();
  final Map<Integer, Modifier> timedMods = new HashMap<>();
  final Map<MotionStamp, Integer> motionTimes = new HashMap<>();
  final Map<String, Integer> stateTimes = new HashMap<>();

  final Map<Integer, String> timingOwners = new HashMap<>();

  void register(String owner, Modifier effect) {
    timedMods.put(effect.serial(), effect);
    timingOwners.put(effect.serial(), owner);
  }

  void remove(int serial) {
    timingOwners.remove(serial);
    timedMods.remove(serial);
  }
}
