package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.io.IOException;
import java.util.*;

/** Match-local evidence and event handlers for drow_ranger. */
final class HeroDrowRangerEvents {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattleRules rules;

  static void install(BattleRegistry registry) {
    new HeroDrowRangerEvents(registry);
  }

  private HeroDrowRangerEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    rules = registry.require(BattleRules.class);
    registry.require(BattleChannelEvents.class).candidate.on("drow_ranger", this::candidate);
    registry.require(BattleChannelEvents.class).interval.on("drow_ranger", this::interval);
  }

  private record SelfCast(int slot, String skill, int tick) {}

  private record SelfStart(int cast, int from, int normal) {}

  private final Map<SelfCast, Integer> candidates = new HashMap<>();
  private final Map<String, SelfStart> live = new HashMap<>();

  private void candidate(int i, Object[] c, String skill) {
    if (skill == null || (int) c[2] < 0 || !good((int) c[6])) return;
    SelfCast ref = new SelfCast((int) c[2], skill, (int) c[8]);
    candidates.merge(ref, i, (a, b) -> -1);
  }

  private void interval(Object[] e, String k, Set<Integer> measured) throws IOException {
    if (!rules.statusChannel(k)
        || !("modifier_" + k).equals(e[5])
        || e[3] == null
        || !e[3].equals(e[4])) return;
    int slot = input.slot((String) e[4]);
    if (slot < 0) return;
    int time = millis(((Number) e[1]).doubleValue());
    String id = k + "/" + slot;
    if ("modifier_add".equals(e[2])) {
      live.remove(id);
      int i = candidates.getOrDefault(new SelfCast(slot, k, (int) e[0]), -1);
      if (i < 0 || measured.contains(i)) return;
      Object[] c = journal.casts.get(i);
      if (Math.abs(time - (int) c[0]) > 70) return;
      int normal =
          e[7] instanceof Number n && n.doubleValue() > 0
              ? millis(n.doubleValue())
              : BattleCatalog.channel(k, (int) c[9]);
      live.put(id, new SelfStart(i, time, normal));
    } else if ("modifier_remove".equals(e[2])) {
      SelfStart start = live.remove(id);
      if (start == null || time < start.from || !measured.add(start.cast)) return;
      Object[] c = journal.casts.get(start.cast);
      journal.add(journal.channels, start.from, time, start.cast, start.normal, c[6], 0, 0, -1);
    }
  }
}
