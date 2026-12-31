package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayExport.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.processor.entities.*;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;

/** Synchronize the packet stages. No module retains the packet after clearPacket. */
final class BattleObjectDispatch {
  private final BattleFeed game;
  private final BattleStatusInput tablesIn;
  private final BattleLaunchInput launchData;
  private final BattleParticles effects;
  private final BattleRegions areaRows;
  private final BattleObjectEvents objectsIn;
  private final BattleModifierPackets statuses;
  private final BattleEntityPackets entitiesIn;
  private final BattleParticlePackets particleInput;
  private final BattleLaunchDispatch launches;
  private final BattleMotionDispatch movements;
  private final BattleLinkDispatch linksIn;
  private final BattleRegionDispatch regionsIn;

  BattleObjectDispatch(BattleRegistry registry) {
    this.game = registry.require(BattleFeed.class);
    this.tablesIn = registry.require(BattleStatusInput.class);
    this.launchData = registry.require(BattleLaunchInput.class);
    this.effects = registry.require(BattleParticles.class);
    this.areaRows = registry.require(BattleRegions.class);
    this.objectsIn = registry.require(BattleObjectEvents.class);
    this.statuses = registry.require(BattleModifierPackets.class);
    this.entitiesIn = registry.require(BattleEntityPackets.class);
    this.particleInput = registry.require(BattleParticlePackets.class);
    this.launches = registry.require(BattleLaunchDispatch.class);
    this.movements = registry.require(BattleMotionDispatch.class);
    this.linksIn = registry.require(BattleLinkDispatch.class);
    this.regionsIn = registry.require(BattleRegionDispatch.class);
  }

  void flush(int tick) throws IOException {
    objectsIn.beforeLinks(tick);
    try (var timing = game.profile.enter("battle.links", tablesIn.pendingMods.size())) {
      linksIn.updateConnections(tick);
    }
    objectsIn.afterLinks(tick);
    try (var timing =
        game.profile.enter(
            "battle.status", tablesIn.endedMods.size() + tablesIn.pendingMods.size())) {
      statuses.flush(tick);
    }
    movements.finishDisplacements();
    objectsIn.beforeStates(tick);
    objectsIn.tracked(tick);
    objectsIn.beforeUnits(tick);
    objectsIn.pendingParticles(tick);
    try (var timing = game.profile.enter("battle.units", tablesIn.newUnits.size())) {
      entitiesIn.flush(tick);
    }
    objectsIn.visibility();
    objectsIn.beforeSampling(tick);
    try (var timing = game.profile.enter("battle.regions", areaRows.active.size())) {
      regionsIn.sample();
    }
    objectsIn.afterSampling(tick);
    try (var timing = game.profile.enter("battle.particle.flush", effects.particles.size())) {
      particleInput.flush(tick);
    }
    // The last wave can be launched in the packet closing its thinker.
    // Keep its full identity through dispatch of all projectile starts.
    try (var timing =
        game.profile.enter(
            "battle.launch.flush", launchData.starts.size() + launchData.launches.size())) {
      launches.updateFlights();
    }
    regionsIn.expire(tick);
    objectsIn.regionsClosed(tick);
    movements.endMotions(tick);
    objectsIn.afterMotions(tick);
    statuses.clearPacket();
    particleInput.clearPacket();
  }
}
