package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayExport.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.processor.entities.*;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;

/** Sample only live rows in insertion order. Each row decides its own end conditions. */
final class BattleRegionDispatch {
  private final BattleInput input;
  private final BattleStatusInput tablesIn;
  private final BattleRegions areaRows;
  private final BattleIntervals intervals;

  BattleRegionDispatch(BattleRegistry registry) {
    this.input = registry.require(BattleInput.class);
    this.tablesIn = registry.require(BattleStatusInput.class);
    this.areaRows = registry.require(BattleRegions.class);
    this.intervals = registry.require(BattleIntervals.class);
  }

  void sample() throws IOException {
    for (Area z : areaRows.active.values()) if (!tablesIn.deleted.contains(z.parent)) z.sample();
  }

  void expire(int tick) throws IOException {
    intervals.motionTimes.clear();
    for (Iterator<Area> it = areaRows.cloneBuffs.values().iterator(); it.hasNext(); ) {
      Area z = it.next();
      if (z.expireClone()) it.remove();
    }
    for (Iterator<Area> it = areaRows.beamAreas.values().iterator(); it.hasNext(); ) {
      Area z = it.next();
      if (z.expireBeam(tick)) it.remove();
    }
    // The strike particle often arrives in the very packet deleting
    // the warning thinker. Associate it before closing that interval.
    for (Iterator<Area> it = areaRows.active.values().iterator(); it.hasNext(); ) {
      Area z = it.next();
      if (z.expire()) it.remove();
    }
  }

  void finish() throws IOException {
    for (Area z : areaRows.active.values()) {
      z.evidence |= BattleRules.CLIPPED;
      z.finish(input.now + 1);
    }
    for (Area z : areaRows.cloneBuffs.values()) {
      z.evidence |= BattleRules.CLIPPED;
      z.finish(input.now + 1);
    }
    for (Area z : areaRows.beamAreas.values()) {
      z.evidence |= BattleRules.CLIPPED;
      z.finish(input.now + 1);
    }
    for (Area z : areaRows.particleAreas.values()) {
      z.truncateParticle();
    }
  }

  void reset() {
    areaRows.active.clear();
    areaRows.cloneBuffs.clear();
    areaRows.beamAreas.clear();
    areaRows.particleAreas.clear();
  }
}
