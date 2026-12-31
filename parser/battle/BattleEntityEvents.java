package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;

import skadistats.clarity.model.*;
import skadistats.clarity.processor.runner.Context;

/**
 * Subscribe to raw Clarity entity classes and particle creation names independently of the roster.
 */
final class BattleEntityEvents {
  final BattleRoute<CreatedHandler> created;
  final BattleRoute<DeletedHandler> deleted;
  final BattleRoute<UpdatedHandler> updated;
  final BattleRoute<ResourceHandler> resource;
  final BattleRoute<SoundHandler> sound;

  BattleEntityEvents(BattleRegistry registry) {
    created = new BattleRoute<>(registry, "created");
    deleted = new BattleRoute<>(registry, "deleted");
    updated = new BattleRoute<>(registry, "updated");
    resource = new BattleRoute<>(registry, "resource");
    sound = new BattleRoute<>(registry, "sound");
  }

  interface CreatedHandler {
    void receive(String type, Entity e);
  }

  void created(String sourceKey, String type, Entity e) {
    var listener = this.created.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        listener.handle.receive(type, e);
      }
  }

  interface DeletedHandler {
    void receive(Entity e);
  }

  void deleted(String sourceKey, Entity e) {
    var listener = this.deleted.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        listener.handle.receive(e);
      }
  }

  interface UpdatedHandler {
    void receive(Entity e, FieldPath[] paths, int count);
  }

  void updated(String sourceKey, Entity e, FieldPath[] paths, int count) {
    var listener = this.updated.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        listener.handle.receive(e, paths, count);
      }
  }

  interface ResourceHandler {
    void receive(String res, int owner);
  }

  void resource(String sourceKey, String res, int owner) {
    var listener = this.resource.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        listener.handle.receive(res, owner);
      }
  }

  interface SoundHandler {
    void receive(
        Context ctx, skadistats.clarity.wire.shared.s2.proto.S2GameEvents.CMsgSosStartSoundEvent m);
  }

  void sound(
      String sourceKey,
      Context ctx,
      skadistats.clarity.wire.shared.s2.proto.S2GameEvents.CMsgSosStartSoundEvent m) {
    var listener = this.sound.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        listener.handle.receive(ctx, m);
      }
  }
}
