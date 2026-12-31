package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayExport.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.processor.entities.*;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;

/** Hero life, Roshan and structure health observations matched to objective deaths. */
final class BattleObjectiveLog {
  private final BattleFeed game;
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattlePositions actors;
  private final BattleStatusInput tablesIn;
  private final BattleLogEvents reports;

  BattleObjectiveLog(BattleRegistry registry) {
    this.game = registry.require(BattleFeed.class);
    this.input = registry.require(BattleInput.class);
    this.journal = registry.require(BattleJournal.class);
    this.actors = registry.require(BattlePositions.class);
    this.tablesIn = registry.require(BattleStatusInput.class);
    this.reports = registry.require(BattleLogEvents.class);
  }

  private final Map<Integer, Entity> objectives = new LinkedHashMap<>();
  private final Map<Integer, Integer> objectiveHealth = new HashMap<>();

  void created(String type, Entity e) {
    if (type.contains("Roshan") || type.contains("Barracks") || type.endsWith("_Tower"))
      objectives.put(e.getHandle(), e);
  }

  void remove(int handle) {
    objectives.remove(handle);
  }

  void sample() {
    for (int h : tablesIn.deleted) {
      objectives.remove(h);
      objectiveHealth.remove(h);
    }
    for (Entity e : objectives.values())
      objectiveHealth.put(e.getHandle(), integer(n(e, "m_iHealth"), 0));
  }

  void global(Log l) throws IOException {
    if (l.realTarget()) {
      int j = input.slot(l.target());
      if (j < 0) return;
      Point p = position(game.hero(j));
      List<Integer> lifeLog = actors.life.get(j);
      if (!lifeLog.isEmpty()
          && lifeLog.get(lifeLog.size() - 1) == 1
          && l.time() >= lifeLog.get(lifeLog.size() - 2)) {
        lifeLog.add(l.time());
        lifeLog.add(0);
      }
      boolean consumed = reports.deathFlag(l, j, p);
      journal.add(journal.globals, l.time(), consumed ? 1 : 0, j, x(p), y(p), l.tick());
      return;
    }
    boolean roshan = "npc_dota_roshan".equals(l.target());
    boolean tower = l.target().contains("_tower");
    int team = l.target().contains("goodguys") ? 2 : 3;
    Entity match = null;
    for (Entity e : objectives.values()) {
      String unit = game.unitName(e);
      if (roshan) {
        if (!l.target().equals(unit)) continue;
      } else {
        if (integer(n(e, "m_iTeamNum"), 0) != team
            || !name(e).contains(tower ? "Tower" : "Barracks")) continue;
        if (unit != null
            && (unit.contains("_tower") || BARRACKS.matcher(unit).matches())
            && !unit.equals(l.target())) continue;
      }
      if (integer(n(e, "m_iHealth"), -1) != 0
          || objectiveHealth.getOrDefault(e.getHandle(), 0) <= 0) continue;
      if (match != null) {
        match = null;
        journal.note("ambiguousObjective");
        break;
      }
      match = e;
    }
    Point p = position(match);
    journal.add(
        journal.globals,
        l.time(),
        roshan ? 4 : tower ? 2 : 3,
        input.slot(l.actor()),
        x(p),
        y(p),
        l.tick(),
        journal.key(l.target()));
  }
}
