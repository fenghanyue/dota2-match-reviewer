package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.io.IOException;
import skadistats.clarity.model.*;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;

/**
 * Subscribe by actual ability, carrier or resource. Keep packet identity across changes in actor.
 */
final class BattleLaunchEvents {
  final BattleSignal<PacketHandler> packet;
  final BattleRoute<OriginHandler> origin;
  final BattleSignal<ActorHandler> actor;
  final BattleSignal<AnonymousHandler> anonymous;
  final BattleRoute<LaunchHandler> launch;
  final BattleSignal<BeforeUpdateHandler> beforeUpdate;
  final BattleSignal<AfterUpdateHandler> afterUpdate;

  BattleLaunchEvents(BattleRegistry registry) {
    var profile = registry.require(ReplayProfile.class);
    packet = new BattleSignal<>(profile, "packet");
    origin = new BattleRoute<>(registry, "origin");
    actor = new BattleSignal<>(profile, "actor");
    anonymous = new BattleSignal<>(profile, "anonymous");
    launch = new BattleRoute<>(registry, "launch");
    beforeUpdate = new BattleSignal<>(profile, "beforeUpdate");
    afterUpdate = new BattleSignal<>(profile, "afterUpdate");
  }

  interface PacketHandler {
    void receive(CDOTAUserMsg_TE_Projectile m);
  }

  void packet(CDOTAUserMsg_TE_Projectile m) {
    var entries = this.packet.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive(m);
      }
    }
  }

  interface OriginHandler {
    boolean receive(Entity e);
  }

  boolean origin(String sourceKey, Entity e) {
    var listener = this.origin.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        return listener.handle.receive(e);
      }
    return false;
  }

  interface ActorHandler {
    int receive(Launch l, int actor);
  }

  int actor(Launch l, int actor) {
    var entries = this.actor.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        int value = listener.handle.receive(l, actor);
        if (value != actor) return value;
      }
    }
    return actor;
  }

  interface AnonymousHandler {
    String receive(Launch l);
  }

  String anonymous(Launch l) {
    var entries = this.anonymous.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        String value = listener.handle.receive(l);
        if (value != null) return value;
      }
    }
    return null;
  }

  interface LaunchHandler {
    void receive(Launch l, String k, Entity source, Entity dest, Point p, int actor, int target)
        throws IOException;
  }

  void launch(
      String sourceKey,
      Launch l,
      String k,
      Entity source,
      Entity dest,
      Point p,
      int actor,
      int target)
      throws IOException {
    var listener = this.launch.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        listener.handle.receive(l, k, source, dest, p, actor, target);
      }
  }

  String provider(String id) {
    return launch.owner(id) != null ? id : "legacy";
  }

  interface BeforeUpdateHandler {
    void receive() throws IOException;
  }

  void beforeUpdate() throws IOException {
    var entries = this.beforeUpdate.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive();
      }
    }
  }

  interface AfterUpdateHandler {
    void receive() throws IOException;
  }

  void afterUpdate() throws IOException {
    var entries = this.afterUpdate.listeners();
    for (int i = 0, size = entries.size(); i < size; i++) {
      var listener = entries.get(i);
      try (var timing = listener.enter()) {
        listener.handle.receive();
      }
    }
  }
}
