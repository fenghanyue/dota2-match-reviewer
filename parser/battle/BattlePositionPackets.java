package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.BattlePositions.Path;
import static io.github.fenghanyue.dotareplay.ReplayExport.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.processor.entities.*;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;

/** Capture life and movement in elapsed game time. Observe the original slot cadence. */
final class BattlePositionPackets {
  private final BattleFeed game;
  private final BattleInput input;
  private final BattlePositions actors;
  private final BattleCycle cycle;
  private final BattleSlotObservation slotsIn;

  BattlePositionPackets(BattleRegistry registry) {
    this.game = registry.require(BattleFeed.class);
    this.input = registry.require(BattleInput.class);
    this.actors = registry.require(BattlePositions.class);
    this.cycle = registry.require(BattleCycle.class);
    this.slotsIn = registry.require(BattleSlotObservation.class);
  }

  void sample(int t, int pickedUp) throws IOException {
    try (var timing = game.profile.enter("battle.positions", 10)) {
      for (int j = 0; j < 10; j++) {
        Entity e = game.hero(j);
        Point p = position(e);
        List<Integer> log = actors.life.get(j);
        if (!game.active()) trimAfter(log, 2, input.now);
        int alive = integer(n(e, "m_iHealth"), 0) > 0 ? 1 : 0;
        boolean change = log.isEmpty() || log.get(log.size() - 1) != alive;
        if (change) {
          log.add(input.now);
          log.add(alive);
        }
        if ((alive == 1
                && ((t & 1) == 0
                    || actors.instantCuts.contains(j)
                    || actors.paths[j].oldMask != game.mask(j)))
            || change
            || !game.active())
          actors.paths[j].at(
              input.now,
              actors.next(j, p),
              game.mask(j),
              change || actors.instantCuts.contains(j) || alive == 0);
        actors.previous[j] = p;
        actors.previousHeroHandle[j] = handle(e);
        actors.previousHeroAlive[j] = alive == 1;
        actors.previousHeroMask[j] = game.mask(j);
        slotsIn.read(e, j, p, t, pickedUp);
      }
      cycle.positionsRecorded(t);
      slotsIn.clear();
      actors.clearPacket();
    }
  }

  void reset() {
    Arrays.fill(actors.previousHeroHandle, 0);
    Arrays.fill(actors.previousHeroAlive, false);
    actors.instantCuts.clear();

    for (Path p : actors.paths) p.speedHint = 0;
  }
}
