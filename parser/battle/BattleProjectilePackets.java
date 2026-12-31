package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayExport.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.processor.entities.*;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;

/** Raw native projectile messages and ordered packet-local launch buffers. */
final class BattleProjectilePackets {
  private final BattleFeed game;
  private final BattleInput input;
  private final BattleLaunchInput launchData;
  private final BattleLaunchEvents flying;

  BattleProjectilePackets(BattleRegistry registry) {
    this.game = registry.require(BattleFeed.class);
    this.input = registry.require(BattleInput.class);
    this.launchData = registry.require(BattleLaunchInput.class);
    this.flying = registry.require(BattleLaunchEvents.class);
  }

  void projectile(CDOTAUserMsg_TE_Projectile m) {
    flying.packet(m);
    if (!game.active()
        || m.getMoveSpeed() <= 0
        || !good(m.getTarget())
        || launchData.launches.size() >= 4096) return;
    Entity source = input.entity(m.getSource());
    boolean nonPlayer = flying.origin(BattleProviders.distinctUnit(game.unitName(source)), source);
    if (m.getIsAttack() && input.slot(m.getSource()) < 0 && !nonPlayer) return;
    launchData.launches.add(
        new Launch(
            m.getHandle(),
            m.getSource(),
            m.getTarget(),
            m.getAbility(),
            m.getMoveSpeed(),
            input.resource(m.getParticleSystemHandle()),
            nonPlayer ? position(input.entity(m.getSource())) : null,
            m.getIsAttack(),
            m.getDodgeable()));
  }

  void projectileAt(CDOTAUserMsg_TE_ProjectileLoc m) {
    if (!game.active()
        || m.getMoveSpeed() <= 0
        || !m.hasSourceLoc()
        || !good(m.getTarget())
        || launchData.launches.size() >= 4096) return;
    var s = m.getSourceLoc();
    launchData.launches.add(
        new Launch(
            m.getHandle(),
            m.getSource(),
            m.getTarget(),
            0,
            m.getMoveSpeed(),
            input.resource(m.getParticleSystemHandle()),
            world(s.getX(), s.getY()),
            m.getIsAttack(),
            m.getDodgeable()));
  }

  void dodge(CDOTAUserMsg_DodgeTrackingProjectiles m) {
    if (game.active())
      launchData.dodges.put(handle(input.index(m.getEntindex())), m.getAttacksOnly());
  }

  void linear(CDOTAUserMsg_CreateLinearProjectile m) {
    if (!game.active() || !m.hasVelocity() || !m.hasOrigin() || launchData.starts.size() >= 4096)
      return;
    var o = m.getOrigin();
    var v = m.getVelocity();
    var a = m.getAcceleration();
    Point start = world(o.getX(), o.getY());
    if (start == null || !(Math.hypot(v.getX(), v.getY()) > 0)) return;
    launchData.starts.add(
        new Linear(
            m.getHandle(),
            handle(input.index(m.getEntindex())),
            start,
            v.getX(),
            v.getY(),
            a.getX(),
            a.getY(),
            m.getDistance(),
            m.getMaxSpeed(),
            m.getFowRadius(),
            input.resource(m.getParticleIndex())));
  }

  void destroy(CDOTAUserMsg_DestroyLinearProjectile m) {
    if (game.active()) launchData.stops.add(m.getHandle());
  }
}
