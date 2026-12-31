package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayExport.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.io.IOException;
import java.util.*;
import skadistats.clarity.event.Insert;
import skadistats.clarity.model.*;
import skadistats.clarity.processor.entities.*;
import skadistats.clarity.processor.reader.OnMessage;
import skadistats.clarity.processor.resources.Resources;
import skadistats.clarity.processor.resources.UsesResources;
import skadistats.clarity.processor.runner.Context;
import skadistats.clarity.processor.stringtables.StringTables;
import skadistats.clarity.processor.stringtables.UsesStringTable;
import skadistats.clarity.wire.dota.common.proto.DOTAModifiers.CDOTAModifierBuffTableEntry;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;
import skadistats.clarity.wire.shared.demo.proto.DemoUserMessages.CUserMsg_ParticleManager;

/**
 * Optional battle stream. All times here are elapsed game milliseconds. Read entity state only
 * after the complete packet, never at order time. The original combat log (including its arrival
 * ticks) stays untouched. See docs/BATTLE_REPLAY.md for the wire columns and evidence flags.
 */
@UsesResources
@UsesEntities
@UsesStringTable("UnitNames")
public final class BattleExport {
  @Insert private Entities entities;
  @Insert private Resources resources;
  @Insert private StringTables tables;
  private final BattleFeed game;
  private final BattleInnates innates;
  private final BattleRegistry registry;
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattleCastIndex castIndex;
  private final BattleCombatLog logbook;
  private final BattleStatusInput tablesIn;
  private final BattleCopyIndex copyRows;
  private final BattleCycle cycle;
  private final BattleSlotObservation slotsIn;
  private final BattleOrderPackets buttons;
  private final BattleObjectiveLog objectives;
  private final BattleCombatPackets logsIn;
  private final BattleModifierPackets statuses;
  private final BattleEntityPackets entitiesIn;
  private final BattleParticlePackets particleInput;
  private final BattleProjectilePackets projectileInput;
  private final BattleLaunchDispatch launches;
  private final BattleMotionDispatch movements;
  private final BattleLinkDispatch linksIn;
  private final BattleChannelPackets channelInput;
  private final BattleCopyPackets copiesIn;
  private final BattlePositionPackets positions;
  private final BattleRegionDispatch regionsIn;
  private final BattleObjectDispatch objectInput;
  private final BattleSummary summary;

  BattleExport(BattleFeed game, String build) {
    this(game, build, new BattleRegistry(game.profile));
  }

  BattleExport(BattleFeed game, String build, BattleRegistry registry) {
    this.registry = registry;
    this.game = registry.offer(game);
    innates = registry.offer(new BattleInnates());
    registry.offer(new BattleRules(build, game.profile));
    input = registry.offer(new BattleInput(game, () -> entities, () -> resources, () -> tables));
    journal = registry.offer(new BattleJournal(input));
    registry.offer(new BattlePositions(journal));
    castIndex = registry.offer(new BattleCastIndex(input, game));
    registry.offer(new BattleCommands());
    logbook = registry.offer(new BattleCombatLog());
    tablesIn = registry.offer(new BattleStatusInput());
    registry.offer(new BattleLaunchInput());
    registry.offer(new BattleParticles());
    copyRows = registry.offer(new BattleCopyIndex());
    registry.offer(new BattleRegions(registry));
    registry.offer(new BattleIntervals());
    registry.offer(new BattleMarkers());
    registry.offer(new BattleFlightIndex());
    registry.offer(new BattleLinkIndex());
    registry.offer(new BattleMotionIndex());
    registry.offer(new BattleChannelIndex());
    cycle = registry.offer(new BattleCycle(registry));
    registry.offer(new BattleEntityEvents(registry));
    registry.offer(new BattleLogEvents(registry));
    slotsIn = registry.offer(new BattleSlotObservation(registry, game));
    registry.offer(new BattleActors(registry));
    registry.offer(new BattleAttributes(registry));
    registry.offer(new BattleReleases(registry));
    registry.offer(new BattleObjectEvents(registry));
    registry.offer(new BattleCompletion(registry));
    registry.offer(new BattleButtonEvents(registry));
    registry.offer(new BattleTableEvents(registry));
    registry.offer(new BattleModifierEvents(registry));
    registry.offer(new BattleUnitEvents(registry));
    registry.offer(new BattleChannelEvents(registry));
    registry.offer(new BattleControllerEvents(registry));
    registry.offer(new BattleLinkEvents(registry));
    registry.offer(new BattleCopyEvents(registry));
    registry.offer(new BattleHitEvents(registry));
    registry.offer(new BattleLaunchEvents(registry));
    registry.offer(new BattleLinearEvents(registry));
    registry.offer(new BattleParticleEvents(registry));
    buttons = registry.offer(new BattleOrderPackets(registry));
    objectives = registry.offer(new BattleObjectiveLog(registry));
    logsIn = registry.offer(new BattleCombatPackets(registry));
    statuses = registry.offer(new BattleModifierPackets(registry));
    entitiesIn = registry.offer(new BattleEntityPackets(registry));
    particleInput = registry.offer(new BattleParticlePackets(registry));
    projectileInput = registry.offer(new BattleProjectilePackets(registry));
    launches = registry.offer(new BattleLaunchDispatch(registry));
    movements = registry.offer(new BattleMotionDispatch(registry));
    linksIn = registry.offer(new BattleLinkDispatch(registry));
    channelInput = registry.offer(new BattleChannelPackets(registry));
    copiesIn = registry.offer(new BattleCopyPackets(registry));
    positions = registry.offer(new BattlePositionPackets(registry));
    regionsIn = registry.offer(new BattleRegionDispatch(registry));
    objectInput = registry.offer(new BattleObjectDispatch(registry));
    summary = registry.offer(new BattleSummary(registry));
    UnknownRelease.install(registry);
    UnknownRegion.install(registry);
    UnknownObserved.install(registry);
    UnknownChannel.install(registry);
    UnknownContact.install(registry);
    UnknownTracker.install(registry);
    UnknownLinearTrace.install(registry);
    UnknownControlPoints.install(registry);
    UnknownEffect.install(registry);
  }

  void enable(String id) {
    registry.enable(id);
  }

  void selected(String id) {
    cycle.selected(id);
  }

  void talent(int slot, String skill) {
    castIndex.talent(slot, skill);
  }

  @OnMessage(CDOTAUserMsg_SpectatorPlayerUnitOrders.class)
  public void order(Context ctx, CDOTAUserMsg_SpectatorPlayerUnitOrders o) {
    try (var timing = game.profile.enter("battle.input.order", 1)) {
      buttons.order(ctx, o);
    }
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
    try (var timing = game.profile.enter("battle.input.combat", 1)) {
      logsIn.combat(t, e, type, actor, target, k, realActor, realTarget);
    }
  }

  void modifier(int id, String k, CDOTAModifierBuffTableEntry entry) {
    try (var timing = game.profile.enter("battle.input.modifier", 1)) {
      statuses.modifier(id, k, entry);
    }
  }

  @OnEntityUpdated(classPattern = BattleProviders.UPDATE_CLASSES)
  public void onObservedChange(Entity e, FieldPath[] paths, int count) {
    try (var timing = game.profile.enter("battle.input.onObservedChange", 1)) {
      entitiesIn.onObservedChange(e, paths, count);
    }
  }

  @OnEntityCreated
  public void created(Entity e) {
    try (var timing = game.profile.enter("battle.input.created", 1)) {
      entitiesIn.created(e);
    }
  }

  @OnEntityDeleted
  public void deleted(Entity e) {
    try (var timing = game.profile.enter("battle.input.deleted", 1)) {
      entitiesIn.deleted(e);
    }
  }

  @OnEntityUpdated(classPattern = ".*(?:Ability|Item).*")
  public void changed(Entity e, FieldPath[] paths, int count) {
    try (var timing = game.profile.enter("battle.input.changed", 1)) {
      buttons.changed(e, paths, count);
    }
  }

  @OnMessage(skadistats.clarity.wire.shared.s2.proto.S2GameEvents.CMsgSosStartSoundEvent.class)
  public void sound(
      Context ctx, skadistats.clarity.wire.shared.s2.proto.S2GameEvents.CMsgSosStartSoundEvent m) {
    try (var timing = game.profile.enter("battle.input.sound", 1)) {
      entitiesIn.sound(ctx, m);
    }
  }

  @OnMessage(CUserMsg_ParticleManager.class)
  public void particle(CUserMsg_ParticleManager m) {
    try (var timing = game.profile.enter("battle.input.particle", 1)) {
      particleInput.particle(m);
    }
  }

  @OnMessage(CDOTAUserMsg_TE_Projectile.class)
  public void projectile(CDOTAUserMsg_TE_Projectile m) {
    try (var timing = game.profile.enter("battle.input.projectile", 1)) {
      projectileInput.projectile(m);
    }
  }

  @OnMessage(CDOTAUserMsg_TE_ProjectileLoc.class)
  public void projectileAt(CDOTAUserMsg_TE_ProjectileLoc m) {
    try (var timing = game.profile.enter("battle.input.projectileAt", 1)) {
      projectileInput.projectileAt(m);
    }
  }

  @OnMessage(CDOTAUserMsg_DodgeTrackingProjectiles.class)
  public void dodge(CDOTAUserMsg_DodgeTrackingProjectiles m) {
    try (var timing = game.profile.enter("battle.input.dodge", 1)) {
      projectileInput.dodge(m);
    }
  }

  @OnMessage(CDOTAUserMsg_CreateLinearProjectile.class)
  public void linear(CDOTAUserMsg_CreateLinearProjectile m) {
    try (var timing = game.profile.enter("battle.input.linear", 1)) {
      projectileInput.linear(m);
    }
  }

  @OnMessage(CDOTAUserMsg_DestroyLinearProjectile.class)
  public void destroy(CDOTAUserMsg_DestroyLinearProjectile m) {
    try (var timing = game.profile.enter("battle.input.destroy", 1)) {
      projectileInput.destroy(m);
    }
  }

  void reset() {
    cycle.reset();
    statuses.reset();
    movements.reset();
    innates.reset();
    buttons.reset();
    positions.reset();
    linksIn.reset();
    regionsIn.reset();
    particleInput.reset();
    launches.reset();
    if (game.active()) journal.note("tableReset");
  }

  void tick(int t, int pickedUp, boolean synthetic) throws IOException {
    input.advance(millis(game.estimatedClock()), t);
    if (t == game.startTick()) for (String hero : game.heroNames()) registry.enable(hero);
    if (t == game.startTick()) cycle.openingSlots(t);
    slotsIn.announce(pickedUp);
    if (t == game.startTick()) statuses.opening();
    try (var timing = game.profile.enter("battle.innates", 1)) {
      innates.tick(game, entities, input.slots, tablesIn.deleted, input.now);
    }
    buttons.trim(t);
    logsIn.trim(t);
    cycle.opening(t, pickedUp, synthetic);
    cycle.beforeLogs(t);
    try (var timing =
        game.profile.enter("battle.combat.flush", logbook.logs.size() + logbook.opening.size())) {
      logsIn.recordLogs();
    }
    try (var timing = game.profile.enter("battle.copies", copyRows.births.size())) {
      copiesIn.flush(t);
    }
    cycle.afterLogs(t, synthetic);
    statuses.clearTimes();
    buttons.actions(t);
    try (var timing = game.profile.enter("battle.channels", tablesIn.channelChanges.size())) {
      channelInput.updateChannels(t);
    }
    cycle.afterChannels();
    objectInput.flush(t);
    cycle.beforePositions(synthetic);
    positions.sample(t, pickedUp);
    objectives.sample();
    statuses.releases();
  }

  Map<String, Object> finish(List<Object> events) throws IOException {
    try (var scope = game.profile.enter("battle.summary", 1)) {
      return summary.finish(events);
    }
  }
}
