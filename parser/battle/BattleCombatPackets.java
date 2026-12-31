package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayExport.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.processor.entities.*;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;

/** Stage original combat and opening records. Deliver in journal order at the packet boundary. */
final class BattleCombatPackets {
  private final BattleFeed game;
  private final BattleRegistry registry;
  private final BattleInput input;
  private final BattleCastIndex castIndex;
  private final BattleCombatLog logbook;
  private final BattleMarkers markers;
  private final BattleCycle cycle;
  private final BattleLogEvents reports;
  private final BattleReleases releases;
  private final BattleHitEvents damageIn;
  private final BattleObjectiveLog objectives;

  BattleCombatPackets(BattleRegistry registry) {
    this.game = registry.require(BattleFeed.class);
    this.registry = registry;
    this.input = registry.require(BattleInput.class);
    this.castIndex = registry.require(BattleCastIndex.class);
    this.logbook = registry.require(BattleCombatLog.class);
    this.markers = registry.require(BattleMarkers.class);
    this.cycle = registry.require(BattleCycle.class);
    this.reports = registry.require(BattleLogEvents.class);
    this.releases = registry.require(BattleReleases.class);
    this.damageIn = registry.require(BattleHitEvents.class);
    this.objectives = registry.require(BattleObjectiveLog.class);
  }

  void combat(
      int t,
      CombatLogEntry e,
      String type,
      String actor,
      String target,
      String k,
      boolean realActor,
      boolean realTarget)
      throws IOException {
    boolean cast = type.equals("ability") || type.equals("item") || type.equals("ability_trigger");
    // OnCombatLogEntry may run before the first OnTickEnd that sees
    // game start. Hold one packet, then classify on the real horn.
    boolean closing =
        !game.active()
            && BattleCombatLog.closingLog(t, game.endTick(), e.getTimestamp(), game.endTime());
    if (!game.active() && !closing && (game.startTick() >= 0 || !cast || !realActor)) return;
    if (k != null) {
      String owner = BattleCatalog.owner(k);
      if (owner != null) registry.enable(owner);
      else if (k.startsWith("modifier_")) registry.enable(BattleProviders.modifierSource(k));
    }
    reports.combat(t, e, type, actor, target, k, realActor, realTarget);
    boolean death =
        type.equals("death")
            && (realTarget
                || "npc_dota_roshan".equals(target)
                || (target != null
                    && (target.contains("_tower") || BARRACKS.matcher(target).matches())));
    boolean barrageUnit = reports.specialHit(k, e, type, actor, target, k, realActor, realTarget);
    boolean damage =
        type.equals("damage")
            && k != null
            && e.hasValue()
            && e.getValue() > 0
            && (realTarget || reports.unitDamage(k, k, realActor));
    boolean expiry = reports.recordStatus(BattleProviders.modifierSource(k), type, k, realTarget);
    boolean relay = reports.captureRelay(type, k, realActor, realTarget);
    boolean measuredHeal =
        type.equals("heal")
            && realActor
            && reports.healing(k, k, realTarget)
            && e.hasValue()
            && e.getValue() > 0;
    boolean stateEvent =
        reports.captureStatus(
            BattleProviders.modifierSource(k), actor, target, k, type, realActor, realTarget);
    if (!death
        && !damage
        && !barrageUnit
        && !measuredHeal
        && !stateEvent
        && !expiry
        && !relay
        && !(cast && k != null)) return;
    int time = game.active() || closing ? input.logTime(e) : 0;
    if (time < 0) return;
    int vis =
        (e.hasVisibleRadiant() ? 4 + (e.isVisibleRadiant() ? 1 : 0) : 0)
            | (e.hasVisibleDire() ? 8 + (e.isVisibleDire() ? 2 : 0) : 0);
    int flags =
        (e.isInflictorIsStolenAbility() ? 1 : 0)
            | (e.isAttackerHasScepter() ? 2 : 0)
            | (e.isAbilityToggleOn() ? 8 : 0)
            | (e.isAbilityToggleOff() ? 16 : 0)
            | (e.isAttackerIllusion() ? 32 : 0)
            | (e.isWillReincarnate() ? 64 : 0)
            | (e.isTargetIllusion() ? 128 : 0)
            | (type.equals("ability_trigger") ? 256 : 0)
            | (e.isSpellGeneratedAttack() ? 512 : 0)
            | (e.isUsesCharges() ? 1024 : 0);
    if (logbook.logs.size() >= 8192) throw new SizeLimit();
    String owner = damage && e.hasDamageSourceName() ? keyCombat(e.getDamageSourceName()) : null;
    Log log =
        new Log(
            time,
            t,
            type,
            actor,
            target,
            k,
            e.getAbilityLevel(),
            vis,
            flags,
            realActor,
            realTarget,
            e.getValue(),
            e.hasDamageCategory() ? e.getDamageCategory() : -1,
            owner);
    if (game.active() || closing) {
      if (barrageUnit) {
        reports.storeAttack(k, log);
        return;
      }
      logbook.logs.add(log);
      // There is no next live tick. Resolve against the final entity
      // handles before the next packet can replace or delete them.
      if (closing) recordLogs();
    } else {
      if (!logbook.opening.isEmpty() && logbook.opening.get(0).event().tick() != t)
        logbook.opening.clear();
      if (logbook.opening.size() >= 8192) throw new SizeLimit();
      logbook.opening.add(new OpeningCast(e.getTimestamp(), log));
    }
  }

  void recordLogs() throws IOException {
    reports.contactsBegin();
    if (!logbook.opening.isEmpty()) {
      for (OpeningCast p : logbook.opening)
        if (p.event().tick() == game.startTick() && p.stamp() >= game.startTime())
          releases.cast(p.event(), millis(p.stamp() - game.startTime()));
      logbook.opening.clear();
    }
    for (Log l : logbook.logs) {
      reports.beforeContact(BattleProviders.modifierSource(l.name()), l);
      switch (l.type()) {
        case "ability", "item", "ability_trigger" -> releases.cast(l, l.time());
        case "death" -> objectives.global(l);
        case "modifier_add" -> {
          reports.addition(BattleProviders.modifierSource(l.name()), l);
        }
        case "damage", "heal" -> damageIn.hit(l);
      }
    }
    reports.contactsEnd();
    logbook.logs.clear();
  }

  void trim(int t) {
    while (!castIndex.recent.isEmpty() && input.now - castIndex.recent.peekFirst().time() > 10000) {
      Cast old = castIndex.recent.removeFirst();
      markers.flashes.remove(old.id());
      cycle.retire(old.key(), old.id());
    }
  }
}
