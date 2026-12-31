package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.io.IOException;
import java.util.*;
import skadistats.clarity.processor.runner.Context;

/** Match-local evidence and event handlers for shadow_demon. */
final class HeroShadowDemonEvents {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattleFeed game;
  private final BattleIntervals intervals;
  private final BattleHitEvents damageIn;

  static void install(BattleRegistry registry) {
    new HeroShadowDemonEvents(registry);
  }

  private HeroShadowDemonEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    game = registry.require(BattleFeed.class);
    intervals = registry.require(BattleIntervals.class);
    damageIn = registry.require(BattleHitEvents.class);
    registry.require(BattleCycle.class).reset.on("shadow_demon", 0, this::reset);
    registry.require(BattleCycle.class).afterChannels.on("shadow_demon", 20, this::afterChannels);
    registry.require(BattleLogEvents.class).healing.on("shadow_demon", this::healing);
    registry.require(BattleLogEvents.class).captureStatus.on("shadow_demon", this::captureStatus);
    registry.require(BattleEntityEvents.class).sound.on("shadow_demon", this::sound);
    registry.require(BattleModifierEvents.class).consume.on("shadow_demon", 390, this::consume);
    registry
        .require(BattleLogEvents.class)
        .contactsBegin
        .on("shadow_demon", 0, this::contactsBegin);
    registry.require(BattleLogEvents.class).contactsEnd.on("shadow_demon", 0, this::contactsEnd);
    registry.require(BattleLogEvents.class).beforeContact.on("shadow_demon", this::beforeContact);
    registry.require(BattleHitEvents.class).observed.on("shadow_demon", this::observed);
  }

  private static final String SD_DISRUPTION = "shadow_demon_disruption",
      SD_PURGE = "shadow_demon_demonic_purge",
      SD_CLEANSE = "shadow_demon_demonic_cleanse",
      SD_POISON = "shadow_demon_shadow_poison",
      SD_POISON_MOD = "modifier_" + SD_POISON;
  private static final int SD_POISON_BURST_SOUND = (int) 3414050529L, SD_POISON_BURST_HIT = 4096;
  private final Map<Integer, Integer> shadowBurstSounds = new HashMap<>();

  // Native modifier handles identify the recipient and the real ability
  // even when Purge and Cleanse share the same modifier name.
  private boolean shadowDemonStatus(Modifier m, int target) throws IOException {
    if (target < 0 || m.isAura() || input.slot(m.caster()) < 0) return false;
    String ability = input.spell(input.entity(m.ability()));
    if (ability == null
        || !(m.name().equals("modifier_" + SD_DISRUPTION) && ability.equals(SD_DISRUPTION)
            || m.name().equals("modifier_shadow_demon_purge_slow")
                && (ability.equals(SD_PURGE) || ability.equals(SD_CLEANSE)))) return false;
    Object[] row =
        a(
            input.now,
            target,
            journal.key(m.name()),
            input.slot(m.caster()),
            m.aura(),
            m.serial(),
            m.parent(),
            m.caster(),
            journal.key(ability),
            -1,
            m.duration(),
            m.ability(),
            input.mask(input.entity(m.parent())) & input.mask(input.entity(m.caster())));
    journal.add(journal.links, row);
    intervals.heroEffects.put(m.serial(), row);
    return true;
  }

  private void reset() {
    shadowBurstSounds.clear();
  }

  private void afterChannels() {
    shadowBurstSounds.clear();
  }

  private boolean healing(String k, boolean realTarget) {
    return SD_CLEANSE.equals(k) && realTarget;
  }

  private boolean captureStatus(
      String actor, String target, String k, String type, boolean realActor, boolean realTarget) {
    return realActor
        && realTarget
        && SD_POISON_MOD.equals(k)
        && (type.equals("modifier_add")
            || type.equals("modifier_remove")
            || type.equals("modifier_stack_event"));
  }

  private void sound(
      Context ctx, skadistats.clarity.wire.shared.s2.proto.S2GameEvents.CMsgSosStartSoundEvent m) {
    if (m.getSoundeventHash() == SD_POISON_BURST_SOUND) {
      int victim = handle(input.index(m.getSourceEntityIndex()));
      if (input.slot(victim) >= 0) shadowBurstSounds.put(victim, ctx.getTick());
      return;
    }
  }

  private boolean consume(Modifier m, int tick, int j) throws IOException {
    return shadowDemonStatus(m, j);
  }

  private Map<String, Integer> poisonRemovals;

  private void contactsBegin() throws IOException {
    // Both the projectile's hit and the detonation carry SD_POISON
    // as inflictor. Target's explosion sound plus its ordered removal
    // identifies the first matching positive damage after that removal.
    // A fresh add/stack cancels the candidate; a lethal dart logs its
    // damage before the removal and has no detonation sound.
    poisonRemovals = shadowBurstSounds.isEmpty() ? null : new HashMap<>();
  }

  private void contactsEnd() throws IOException {
    poisonRemovals = null;
  }

  private void beforeContact(Log l) {
    String poisonPair =
        l.realActor()
                && l.realTarget()
                && poisonRemovals != null
                && (SD_POISON_MOD.equals(l.name()) || SD_POISON.equals(l.name()))
            ? l.actor() + ":" + l.target()
            : null;
    if (poisonPair != null && SD_POISON_MOD.equals(l.name())) {
      if (l.type().equals("modifier_remove")) poisonRemovals.put(poisonPair, l.tick());
      else poisonRemovals.remove(poisonPair);
    }
  }

  private void observed(Log l) throws IOException {
    int target = l.realTarget() ? input.slot(l.target()) : -1;
    int actor = l.realActor() ? input.slot(l.actor()) : -1;
    if (actor < 0 && target < 0) return;
    // Never attach a damage tick to the most recent cast by
    // proximity alone. Keep the hit at the observed target.
    int victim = target >= 0 ? handle(game.hero(target)) : damageIn.additionalTarget(l, actor);
    Point p = position(input.entity(victim));
    if (p != null) {
      int id = journal.key(l.name());
      String poisonPair =
          l.realActor()
                  && l.realTarget()
                  && poisonRemovals != null
                  && (SD_POISON_MOD.equals(l.name()) || SD_POISON.equals(l.name()))
              ? l.actor() + ":" + l.target()
              : null;
      boolean poisonBurst =
          target >= 0
              && poisonPair != null
              && Objects.equals(l.tick(), poisonRemovals.remove(poisonPair))
              && Objects.equals(l.tick(), shadowBurstSounds.get(victim));
      journal.add(
          journal.hits,
          l.time(),
          id,
          actor,
          target,
          l.mask(),
          p.ix(),
          p.iy(),
          l.tick(),
          victim,
          l.amount(),
          l.category(),
          input.slot(l.owner()),
          l.flags() | (poisonBurst ? SD_POISON_BURST_HIT : 0),
          -1);
    }
  }
}
