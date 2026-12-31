package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;

import io.github.fenghanyue.dotareplay.BattleCopyIndex.Replica;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;

/** Observations by full entity handle. Effects sample and terminate only their own instances. */
final class BattleCopyIndex {
  final Map<Integer, Integer> variants = new HashMap<>();
  final Map<Integer, Replica> copies = new LinkedHashMap<>();
  final Map<Integer, Object[]> livePhases = new HashMap<>();
  final Map<Integer, Integer> vanished = new HashMap<>();
  final Map<Integer, Point> departure = new HashMap<>();

  final Map<Integer, Birth> births = new LinkedHashMap<>();

  abstract static class Replica {
    final Birth birth;
    final int model, owner, controller, variant, from;
    final String skill;
    int flags = -1, hp, max;

    Replica(
        Birth birth, int model, int owner, String skill, int from, int controller, int variant) {
      this.birth = birth;
      this.model = model;
      this.owner = owner;
      this.skill = skill;
      this.from = from;
      this.controller = controller;
      this.variant = variant;
    }

    abstract void sample(Entity unit, int t) throws IOException;

    abstract void close(int end) throws IOException;

    abstract boolean update(Entity unit) throws IOException;
  }
}
