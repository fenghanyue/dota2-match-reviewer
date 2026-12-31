package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import skadistats.clarity.model.*;

/** Region sampling and removal for enigma. */
final class HeroEnigmaRegion {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattleStatusInput tablesIn;
  private final BattleFeed game;
  private final BattleRules rules;

  static void install(BattleRegistry registry) {
    new HeroEnigmaRegion(registry);
  }

  private HeroEnigmaRegion(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    tablesIn = registry.require(BattleStatusInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    registry.require(BattleRegions.class).register("enigma", Region::new);
  }

  private final class Region extends Area {
    private final Packet pullStart;

    Region(Cast cast, int parent, int serial, int start, int duration, Point center, int flags) {
      super(
          game.profile, "enigma", input.now, cast, parent, serial, start, duration, center, flags);
      pullStart =
          "enigma_black_hole".equals(cast.key()) && rules.enabled(cast.key())
              ? input.packet()
              : null;
      if ((flags & BattleRules.SUMMON) != 0
          && start - cast.time() > 100
          && BattleRules.initialGroup(cast.key())) evidence |= BattleRules.SECONDARY;
      if (rules.enabled(cast.key())) {
        if ("enigma_black_hole".equals(cast.key())) {
          radius = cast.radius();
          evidence |= BattleRules.SPECIAL;
          normal = 0; // the channel may be interrupted
        }
        if (BattleRules.delay(cast.key()) > 0) {
          evidence |= BattleRules.WARNING;
          activated = start + BattleRules.delay(cast.key());
        }
      }
    }

    @Override
    void onSample() throws IOException {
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
      if (pullStart != null) end = pullEnd(from, pullStart, input.packet(), cast);
      if (center == null || end <= from || observed >= end) {
        journal.note("noAreaPosition");
        return;
      }
      write(journal, end, castId, rules.shape(cast.key()), packetEnd, cast.clickError(center));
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

  private int pullEnd(int from, Packet first, Packet last, Cast cast) {
    int duration = last.time() - first.time(),
        normal = BattleCatalog.channel(cast.key(), cast.level());
    // The sampled pause flag can include both transition packets. Use
    // the rules counter when it is available and consistent with elapsed
    // ticks, retaining both raw endpoints for a differential audit.
    int span = last.tick() - first.tick(), paused = last.paused() - first.paused();
    if (first.paused() >= 0 && paused > 0 && paused <= span) {
      int measured = (int) Math.round((span - paused) * game.tickMs());
      if (Math.abs(measured - duration) <= 2 * game.tickMs() + 1) duration = measured;
    }
    if (normal > 0 && Math.abs(duration - normal) <= game.tickMs() + 1) duration = normal;
    return from + duration;
  }
}
