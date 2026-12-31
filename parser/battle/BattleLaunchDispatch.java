package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayExport.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleFlightIndex.Tracking;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.processor.entities.*;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;

/**
 * Route packets by actual ability, resource and unit identity. Advance only registered live
 * handles.
 */
final class BattleLaunchDispatch {
  private final BattleFeed game;
  private final BattleInput input;
  private final BattleCastIndex castIndex;
  private final BattleLaunchInput launchData;
  private final BattleFlightIndex travel;
  private final BattleLinkIndex beams;
  private final BattleCopyEvents lineage;
  private final BattleLaunchEvents flying;
  private final BattleLinearEvents rays;

  BattleLaunchDispatch(BattleRegistry registry) {
    this.game = registry.require(BattleFeed.class);
    this.input = registry.require(BattleInput.class);
    this.castIndex = registry.require(BattleCastIndex.class);
    this.launchData = registry.require(BattleLaunchInput.class);
    this.travel = registry.require(BattleFlightIndex.class);
    this.beams = registry.require(BattleLinkIndex.class);
    this.lineage = registry.require(BattleCopyEvents.class);
    this.flying = registry.require(BattleLaunchEvents.class);
    this.rays = registry.require(BattleLinearEvents.class);
  }

  private void startTracking(Launch l) throws IOException {
    Entity source = input.entity(l.source()), dest = input.entity(l.target());
    Point p = l.origin() != null ? l.origin() : position(source);
    String k = input.spell(input.entity(l.ability()));
    int actor = input.slot(l.source()), target = input.slot(l.target());
    String owner = BattleCatalog.owner(k);
    if (l.attack() || owner == null) {
      String raw = BattleProviders.launchSource(l.resource());
      if (raw != null) owner = raw;
      if (l.attack() && actor >= 0 && raw == null) owner = game.heroName(actor);
      else if (owner == null && source != null && l.attack())
        owner = BattleProviders.distinctUnit(game.unitName(source));
      if (owner == null) owner = flying.anonymous(l);
      if (owner == null) owner = BattleProviders.talent(l.resource());
      if (owner == null) owner = BattleCatalog.owner(BattleProviders.line(l.resource()));
      // Also accept build-specific aliases and names supplied only by recent cast evidence.
      if (owner == null && !l.attack() && !l.resource().isEmpty()) {
        for (var it = castIndex.recent.descendingIterator(); it.hasNext(); ) {
          Cast c = it.next();
          if (BattleRules.matches(l.resource(), c.key())) {
            owner = BattleCatalog.owner(c.key());
            break;
          }
        }
      }
    }
    flying.launch(flying.provider(owner), l, k, source, dest, p, actor, target);
  }

  private void startLine(Linear l) throws IOException {
    if (rays.attached(l)) return;
    String owner = BattleProviders.linearSource(l.resource());
    if (owner == null) owner = BattleCatalog.owner(BattleProviders.line(l.resource()));
    if (owner == null)
      for (var it = castIndex.recent.descendingIterator(); it.hasNext(); ) {
        Cast c = it.next();
        if (BattleRules.matches(l.resource(), c.key())) {
          owner = BattleCatalog.owner(c.key());
          break;
        }
      }
    rays.open(rays.provider(owner), l);
  }

  void updateFlights() throws IOException {
    flying.beforeUpdate();
    for (Iterator<Tracking> it = travel.tracking.values().iterator(); it.hasNext(); )
      if (it.next().update()) it.remove();
    flying.afterUpdate();
    for (Launch l : launchData.launches)
      if (!beams.movementMarkers.contains(l) && !lineage.reflection(l.source())) startTracking(l);
    beams.movementMarkers.clear();
    rays.starting();
    for (Linear l : launchData.starts) startLine(l);
    rays.started();
    for (int h : launchData.stops) {
      Object[] row = travel.linear.remove(h);
      String owner = travel.linearSources.remove(h);
      if (owner != null) rays.stop(owner, h, row);
    }
    rays.resetPacket();
    launchData.dodges.clear();
    launchData.launches.clear();
    launchData.starts.clear();
    launchData.stops.clear();
  }

  void finish() throws IOException {
    // Projectiles already in flight stay visible through the last
    // observed tick. A clipped segment supplies no evidence of a hit.
    for (Tracking f : travel.tracking.values()) f.finish(input.now + 1, 5);
    for (var entry : travel.linear.entrySet()) {
      rays.clip(travel.linearSources.get(entry.getKey()), entry.getValue());
    }
  }

  void reset() {
    travel.tracking.clear();
    travel.linear.clear();
    travel.linearSources.clear();
  }
}
