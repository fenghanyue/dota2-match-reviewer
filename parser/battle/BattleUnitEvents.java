package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;

import java.io.IOException;
import skadistats.clarity.model.*;

/**
 * Dispatch units by their raw definition. The owner of a unit can differ from the source of the
 * modifier.
 */
final class BattleUnitEvents {
  private final BattleRoute<java.util.function.IntPredicate> known;

  void observe(String owner, java.util.function.IntPredicate predicate) {
    known.on(owner, predicate);
  }

  boolean known(String definition, int handle) {
    String id = BattleProviders.distinctUnit(definition);
    if (id == null || !known.installed(id)) return false;
    var subscriber = known.owner(id);
    try (var scope = subscriber.enter()) {
      return subscriber.handle.test(handle);
    }
  }

  final BattleRoute<IndependentHandler> independent;
  final BattleRoute<HiddenHandler> hidden;
  final BattleRoute<ReservedHandler> reserved;
  final BattleRoute<OpeningHandler> opening;
  final BattleRoute<FinalPositionHandler> finalPosition;
  final BattleRoute<IdentifiedHandler> identified;
  final BattleRoute<DedicatedHandler> dedicated;
  final BattleRoute<PlacementHandler> placement;
  final BattleRoute<CreateWardHandler> createWard;
  final BattleRoute<SpawnHandler> spawn;

  BattleUnitEvents(BattleRegistry registry) {
    known = new BattleRoute<>(registry, "unitHandle");
    independent = new BattleRoute<>(registry, "independent");
    hidden = new BattleRoute<>(registry, "hidden");
    reserved = new BattleRoute<>(registry, "reserved");
    opening = new BattleRoute<>(registry, "opening");
    finalPosition = new BattleRoute<>(registry, "finalPosition");
    identified = new BattleRoute<>(registry, "identified");
    dedicated = new BattleRoute<>(registry, "dedicated");
    placement = new BattleRoute<>(registry, "placement");
    createWard = new BattleRoute<>(registry, "createWard");
    spawn = new BattleRoute<>(registry, "spawn");
  }

  interface IndependentHandler {
    boolean receive(String unit);
  }

  boolean independent(String sourceKey, String unit) {
    var listener = this.independent.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        return listener.handle.receive(unit);
      }
    return false;
  }

  boolean distinct(String unit) {
    return independent(BattleProviders.distinctUnit(unit), unit);
  }

  interface HiddenHandler {
    boolean receive(Modifier m, int tick) throws IOException;
  }

  boolean hidden(String sourceKey, Modifier m, int tick) throws IOException {
    var listener = this.hidden.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        return listener.handle.receive(m, tick);
      }
    return false;
  }

  interface ReservedHandler {
    boolean receive(String unit);
  }

  boolean reserved(String sourceKey, String unit) {
    var listener = this.reserved.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        return listener.handle.receive(unit);
      }
    return false;
  }

  interface OpeningHandler {
    boolean receive(String type);
  }

  boolean opening(String sourceKey, String type) {
    var listener = this.opening.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        return listener.handle.receive(type);
      }
    return false;
  }

  interface FinalPositionHandler {
    void receive(String unit, Entity e);
  }

  void finalPosition(String sourceKey, String unit, Entity e) {
    var listener = this.finalPosition.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        listener.handle.receive(unit, e);
      }
  }

  interface IdentifiedHandler {
    void receive(String unit, Entity e, int handle, int tick);
  }

  void identified(String sourceKey, String unit, Entity e, int handle, int tick) {
    var listener = this.identified.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        listener.handle.receive(unit, e, handle, tick);
      }
  }

  interface DedicatedHandler {
    boolean receive(String specific, Entity e, int tick) throws IOException;
  }

  boolean dedicated(String sourceKey, String specific, Entity e, int tick) throws IOException {
    var listener = this.dedicated.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        return listener.handle.receive(specific, e, tick);
      }
    return false;
  }

  interface PlacementHandler {
    Cast receive(String type, Entity owner, int tick);
  }

  Cast placement(String sourceKey, String type, Entity owner, int tick) {
    var listener = this.placement.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        return listener.handle.receive(type, owner, tick);
      }
    return null;
  }

  interface CreateWardHandler {
    void receive(int handle, String specific, Entity e, Cast c) throws IOException;
  }

  void createWard(String sourceKey, int handle, String specific, Entity e, Cast c)
      throws IOException {
    var listener = this.createWard.key(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        listener.handle.receive(handle, specific, e, c);
      }
  }

  interface SpawnHandler {
    void receive(String ability, int handle, Entity e, int tick, String specific, String unit)
        throws IOException;
  }

  void spawn(
      String sourceKey,
      String ability,
      int handle,
      Entity e,
      int tick,
      String specific,
      String unit)
      throws IOException {
    var listener = this.spawn.key(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        listener.handle.receive(ability, handle, e, tick, specific, unit);
      }
  }
}
