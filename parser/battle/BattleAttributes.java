package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import skadistats.clarity.model.*;

/**
 * Read contributions from the actual equipment and actual caster independently of the skill owner.
 */
final class BattleAttributes {
  final BattleRoute<CasterBonusHandler> casterBonus;
  final BattleInput input;
  final BattleFeed game;
  final BattleActors identity;
  final BattleRoute<MeasureHandler> measure;
  final BattleRoute<ActiveEffectHandler> activeEffect;

  BattleAttributes(BattleRegistry registry) {
    casterBonus = new BattleRoute<>(registry, "casterBonus");
    input = registry.require(BattleInput.class);
    game = registry.require(BattleFeed.class);
    identity = registry.require(BattleActors.class);
    measure = new BattleRoute<>(registry, "measure");
    activeEffect = new BattleRoute<>(registry, "activeEffect");
  }

  interface CasterBonusHandler {
    int receive(Entity unit, int source);
  }

  int casterBonus(String sourceKey, Entity unit, int source) {
    var listener = this.casterBonus.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        return listener.handle.receive(unit, source);
      }
    return 0;
  }

  int areaBonus(Cast c) {
    return BattleRules.of(c.key()).areaBonus(this, c.source());
  }

  int slotContribution(Entity unit, int slot) {
    Entity item = game.reference(unit, "m_hItems." + SHORT[slot]);
    String key = game.entityKey(item, "item");
    String owner = BattleProviders.bonusSource(key);
    if (owner == null) return 0;
    try (var scope = game.profile.owner(owner, "areaContribution", 1)) {
      return BattleProviders.definition(owner).bonus(key);
    }
  }

  boolean stolenCast(Cast c) {
    return c != null && c.slot() >= 0 && identity.observedCopy(game.heroName(c.slot()), c);
  }

  interface MeasureHandler {
    int receive(Cast c);
  }

  int measure(String sourceKey, Cast c) {
    var listener = this.measure.key(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        return listener.handle.receive(c);
      }
    return c.radius();
  }

  int radius(Cast c) {
    return measure(c.key(), c);
  }

  interface ActiveEffectHandler {
    boolean receive(int handle);
  }

  boolean activeEffect(String sourceKey, int handle) {
    var listener = this.activeEffect.owner(sourceKey);
    if (listener != null)
      try (var timing = listener.enter()) {
        return listener.handle.receive(handle);
      }
    return false;
  }
}
