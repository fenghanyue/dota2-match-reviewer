package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import skadistats.clarity.model.*;

/** Region sampling and removal for invoker. */
final class HeroInvokerRegion {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattleStatusInput tablesIn;
  private final BattleFeed game;
  private final BattleRules rules;

  static void install(BattleRegistry registry) {
    new HeroInvokerRegion(registry);
  }

  private HeroInvokerRegion(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    tablesIn = registry.require(BattleStatusInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    registry.require(BattleRegions.class).register("invoker", Region::new);
  }

  private final class Region extends Area {
    Region(Cast cast, int parent, int serial, int start, int duration, Point center, int flags) {
      super(
          game.profile, "invoker", input.now, cast, parent, serial, start, duration, center, flags);
      if ((flags & BattleRules.SUMMON) != 0
          && start - cast.time() > 100
          && BattleRules.initialGroup(cast.key())) evidence |= BattleRules.SECONDARY;
      if (rules.enabled(cast.key())) {
        if (BattleRules.delay(cast.key()) > 0) {
          evidence |= BattleRules.WARNING;
          activated = start + BattleRules.delay(cast.key());
        }
      }
    }

    @Override
    void onSample() throws IOException {
      // A glacier's parent is its centre. The exported start point
      // and endpoint come from the marker, never from parent motion.
      if ((evidence & BattleRules.GLACIER) != 0) return;
      Entity parentEntity = input.entity(parent);
      if (parentEntity == null) return;
      Point p =
          (evidence & BattleRules.FOLLOW) != 0
              ? position(input.entity(cast.target()))
              : position(parentEntity);
      int vis = input.mask(parentEntity);
      if (p == null) return;
      append(journal, game, input.now, p, vis);
    }

    @Override
    void onEnd(int end, int castId) throws IOException {
      int packetEnd = end;
      if (center == null || end <= from || observed >= end) {
        journal.note("noAreaPosition");
        return;
      }
      if (rules.enabled(cast.key()) && cast.key().equals("invoker_ice_wall") && axisEnd == null)
        return;
      write(
          journal,
          end,
          castId,
          rules.shape(cast.key()),
          packetEnd,
          cast.clickError(
              (evidence & BattleRules.GLACIER) == 0
                  ? center
                  : new Point((center.x() + axisEnd.x()) / 2, (center.y() + axisEnd.y()) / 2)));
    }

    @Override
    void particleEnd() throws IOException {
      int end = input.now;
      finish(end);
    }

    @Override
    boolean expireClone() throws IOException {
      if (tablesIn.endedMods.contains(serial)
          || tablesIn.deleted.contains(parent)
          || integer(n(input.entity(parent), "m_iHealth"), 1) == 0) {
        finish(input.now);
        return true;
      }
      sample();
      return false;
    }

    @Override
    boolean expireBeam(int tick) throws IOException {
      if (!tablesIn.endedMods.contains(serial) && !tablesIn.deleted.contains(parent)) return false;
      finish(input.now);
      return true;
    }

    @Override
    boolean expire() throws IOException {
      if ((serial != 0 && tablesIn.endedMods.contains(serial))
          || tablesIn.deleted.contains(parent)
          || serial == 0 && integer(n(input.entity(parent), "m_iHealth"), 1) == 0) {
        finish(input.now);
        return true;
      }
      return false;
    }

    @Override
    void truncateParticle() throws IOException {
      if (axisEnd != null && normal > input.now - from) {
        evidence |= BattleRules.CLIPPED;
        finish(input.now + 1);
      } else journal.note("particleNoEnd");
    }
  }
}
