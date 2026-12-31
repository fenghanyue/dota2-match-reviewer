package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.BattlePositions.Path;
import static io.github.fenghanyue.dotareplay.ReplayExport.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleCopyIndex.Replica;
import io.github.fenghanyue.dotareplay.BattleFlightIndex.Tracking;
import io.github.fenghanyue.dotareplay.BattleLinkIndex.Connection;
import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import io.github.fenghanyue.dotareplay.BattleRegions.Area;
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
  private final BattleRules rules;
  private final BattleInnates innates = new BattleInnates();

  private final BattleRegistry registry;
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattlePositions actors;
  private final BattleCommands commands = new BattleCommands();
  private final BattleCastIndex castIndex;
  private final BattleCombatLog logbook = new BattleCombatLog();
  private final BattleStatusInput tablesIn = new BattleStatusInput();
  private final BattleLaunchInput launchData = new BattleLaunchInput();
  private final BattleParticles effects;
  private final BattleCopyIndex copyRows;
  private final BattleRegions areaRows;
  private final BattleIntervals intervals;
  private final BattleUnitIndex world;
  private final BattleMarkers markers;
  private final BattleFlightIndex travel;
  private final BattleLinkIndex beams;
  private final BattleMotionIndex forceIndex;
  private final BattleChannelIndex channelRows;
  private final BattleCycle cycle;
  private final BattleEntityEvents unitsIn;
  private final BattleLogEvents reports;
  private final BattleSlotObservation slotsIn;
  private final BattleActors identity;
  private final BattleAttributes traits;
  private final BattleReleases releases;
  private final BattleObjectEvents objectsIn;
  private final BattleCompletion ending;
  private final BattleButtonEvents buttonInput;
  private final BattleTableEvents tableEvents;
  private final BattleModifierEvents occurrence;
  private final BattleUnitEvents unitFilters;
  private final BattleChannelEvents channelsIn;
  private final BattleControllerEvents controllers;
  private final BattleLinkEvents linkInput;
  private final BattleCopyEvents lineage;
  private final BattleHitEvents damageIn;
  private final BattleLaunchEvents flying;
  private final BattleLinearEvents rays;
  private final BattleParticleEvents particlesIn;

  BattleExport(BattleFeed game, String build) {
    registry = new BattleRegistry(game.profile);
    this.game = registry.offer(game);
    rules = registry.offer(new BattleRules(build, game.profile));
    input = registry.offer(new BattleInput(game, () -> entities, () -> resources, () -> tables));
    journal = registry.offer(new BattleJournal(input));
    actors = registry.offer(new BattlePositions(journal));
    castIndex = registry.offer(new BattleCastIndex(input, game));
    registry.offer(commands);
    registry.offer(logbook);
    registry.offer(tablesIn);
    registry.offer(launchData);
    effects = registry.offer(new BattleParticles());
    copyRows = registry.offer(new BattleCopyIndex());
    areaRows = registry.offer(new BattleRegions(registry));
    intervals = registry.offer(new BattleIntervals());
    world = registry.offer(new BattleUnitIndex());
    markers = registry.offer(new BattleMarkers());
    travel = registry.offer(new BattleFlightIndex());
    beams = registry.offer(new BattleLinkIndex());
    forceIndex = registry.offer(new BattleMotionIndex());
    channelRows = registry.offer(new BattleChannelIndex());
    cycle = registry.offer(new BattleCycle(registry));
    unitsIn = registry.offer(new BattleEntityEvents(registry));
    reports = registry.offer(new BattleLogEvents(registry));
    slotsIn = registry.offer(new BattleSlotObservation(registry, game));
    identity = registry.offer(new BattleActors(registry));
    traits = registry.offer(new BattleAttributes(registry));
    releases = registry.offer(new BattleReleases(registry));
    objectsIn = registry.offer(new BattleObjectEvents(registry));
    ending = registry.offer(new BattleCompletion(registry));
    buttonInput = registry.offer(new BattleButtonEvents(registry));
    tableEvents = registry.offer(new BattleTableEvents(registry));
    occurrence = registry.offer(new BattleModifierEvents(registry));
    unitFilters = registry.offer(new BattleUnitEvents(registry));
    channelsIn = registry.offer(new BattleChannelEvents(registry));
    controllers = registry.offer(new BattleControllerEvents(registry));
    linkInput = registry.offer(new BattleLinkEvents(registry));
    lineage = registry.offer(new BattleCopyEvents(registry));
    damageIn = registry.offer(new BattleHitEvents(registry));
    flying = registry.offer(new BattleLaunchEvents(registry));
    rays = registry.offer(new BattleLinearEvents(registry));
    particlesIn = registry.offer(new BattleParticleEvents(registry));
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

  void talent(int slot, String skill) {
    castIndex.talent(slot, skill);
  }

  @OnMessage(CDOTAUserMsg_SpectatorPlayerUnitOrders.class)
  public void order(Context ctx, CDOTAUserMsg_SpectatorPlayerUnitOrders o) {
    if (!game.active()) return;
    buttonInput.order(ctx, o);
    // A move, stop, attack or queued order also invalidates the hint.
    if (o.getUnitsCount() > 64) Arrays.fill(commands.pendingAim, null);
    else
      for (int i = 0; i < o.getUnitsCount(); i++) {
        int j = input.slot(handle(input.index(o.getUnits(i))));
        if (j >= 0) commands.pendingAim[j] = null;
      }
    if (o.getOrderType() < 5
        || (o.getOrderType() > 11
            && o.getOrderType() != 20
            && o.getOrderType() != 26
            && o.getOrderType() != 30
            && o.getOrderType() != 40)
        || !o.hasAbilityId()) return;
    Entity a = input.index(o.getAbilityId());
    String k = input.spell(a);
    registry.observe(k);
    if (k == null
        || (o.getOrderType() == 26 || o.getOrderType() == 40)
            && !buttonInput.orderType(k, k, o.getOrderType())) return;
    Point pos = o.hasPosition() ? world(o.getPosition().getX(), o.getPosition().getY()) : null;
    for (int i = 0; i < Math.min(64, o.getUnitsCount()); i++) {
      Entity source = input.index(o.getUnits(i));
      if (source == null) continue;
      if (o.getOrderType() == 20 || o.getOrderType() == 40) {
        if (commands.autoOrders.size() < 1024)
          commands.autoOrders.merge(
              handle(a), handle(source), (first, last) -> first.equals(last) ? first : 0);
        continue;
      }
      if (commands.orders.size() >= 4096) commands.orders.removeFirst();
      Order order =
          new Order(
              ctx.getTick(),
              handle(source),
              handle(a),
              k,
              o.getOrderType(),
              handle(input.index(o.getTargetIndex())),
              pos,
              o.getSequenceNumber());
      commands.orders.addLast(order);
      int j = input.slot(order.source());
      if (j >= 0 && releases.pending(order, o.getUnitsCount(), o.getQueue()))
        commands.pendingAim[j] = order;
    }
  }

  private void actions(int tick) throws IOException {
    cycle.beforeActions(tick);
    for (var order : commands.autoOrders.entrySet()) {
      int handle = order.getKey(), source = order.getValue(), j = input.slot(source);
      if (j < 0 || !commands.autoChanges.contains(handle)) continue;
      Entity button = input.entity(handle);
      String k = input.spell(button);
      if (k != null) channelsIn.mode(channelsIn.owner(k), handle, source, j, tick, k, button);
    }
    commands.autoOrders.clear();
    commands.autoChanges.clear();
    cycle.afterActions(tick);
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

  void modifier(int id, String k, CDOTAModifierBuffTableEntry entry) {
    innates.update(id, k, entry);
    String owner = BattleProviders.modifierSource(k);
    if (owner != null) tableEvents.raw(owner, k, entry);
    // The first post-horn action can be a switch OFF. Keep the live
    // pregame entry by recyclable table index until heroes are selected.
    if (!game.active()) {
      if (game.startTick() >= 0) return;
      tablesIn.modifiers.remove(id);
      if (entry == null
          || k == null
          || entry.getParent() != entry.getCaster()
          || entry.getAura()
          || !tableEvents.early(owner, k, entry) && rules.toggleSource(k) == null) return;
    }
    Modifier old = tablesIn.modifiers.get(id);
    if (owner != null && tableEvents.refresh(owner, id, k, entry, old)) return;
    if (old != null
        && entry != null
        && old.serial() == entry.getSerialNum()
        && old.parent() == entry.getParent()) return;
    if (owner != null) tableEvents.birth(owner, k, entry);
    if (old != null) {
      String previousOwner = BattleProviders.modifierSource(old.name());
      if (previousOwner != null) tableEvents.ended(previousOwner, old);
      tablesIn.endedMods.add(old.serial());
      if (entry == null || old.serial() != entry.getSerialNum()) {
        if (previousOwner != null) tableEvents.forget(previousOwner, old);
      }
      Motion motion = forceIndex.forced.get(old.serial());
      if (motion != null) tableEvents.motionClosed(motion.cast().key(), old, motion);
      tablesIn.modifiers.remove(id);
    }
    if (entry == null || k == null || !good(entry.getParent())) return;
    if (owner != null) lineage.annotate(owner, k, entry);
    boolean candidate = lineage.table(k, entry);
    if (candidate)
      copyRows.births.put(
          entry.getParent(), new Birth(entry.getParent(), entry.getCaster(), entry.getSerialNum()));
    if (!entry.hasAbility()
        && !candidate
        && !BattleRules.control(k)
        && !tableEvents.withoutAbility(owner, k)) return;
    if (owner != null) tableEvents.live(owner, k, entry);
    Modifier mod =
        new Modifier(
            entry.getSerialNum(),
            entry.getParent(),
            entry.getCaster(),
            entry.getAbility(),
            entry.getAuraOwner(),
            k,
            entry.getAbilityLevel(),
            millis(entry.getDuration()),
            entry.getAura());
    tablesIn.modifiers.put(id, mod);
    if (owner != null) tableEvents.motionOrigin(owner, mod);
    if (game.active()) tablesIn.pendingMods.add(mod);
  }

  void reset() {
    cycle.reset();
    intervals.timedMods.clear();
    intervals.timingOwners.clear();
    intervals.motionTimes.clear();
    forceIndex.displacements.clear();
    innates.reset();
    Arrays.fill(commands.pendingAim, null);
    Arrays.fill(actors.previousHeroHandle, 0);
    Arrays.fill(actors.previousHeroAlive, false);
    actors.instantCuts.clear();

    for (Path p : actors.paths) p.speedHint = 0;
    beams.connecting.clear();
    beams.legs.clear();
    beams.movementMarkers.clear();

    tablesIn.removedThinkers.clear();
    tablesIn.modifiers.clear();
    tablesIn.pendingMods.clear();
    tablesIn.endedMods.clear();
    intervals.heroEffects.clear();
    commands.autoOrders.clear();
    commands.autoChanges.clear();
    areaRows.active.clear();
    areaRows.cloneBuffs.clear();
    areaRows.beamAreas.clear();
    areaRows.particleAreas.clear();
    effects.particles.clear();
    commands.orders.clear();
    travel.tracking.clear();
    travel.linear.clear();
    travel.linearSources.clear();
    if (game.active()) journal.note("tableReset");
  }

  @OnEntityUpdated(classPattern = BattleProviders.UPDATE_CLASSES)
  public void onObservedChange(Entity e, FieldPath[] paths, int count) {
    unitsIn.updated(BattleProviders.entitySource(name(e)), e, paths, count);
  }

  @OnEntityCreated
  public void created(Entity e) {
    String type = name(e);
    unitsIn.created(BattleProviders.entitySource(type), type, e);
    if (type.contains("Roshan") || type.contains("Barracks") || type.endsWith("_Tower"))
      world.objectives.put(e.getHandle(), e);
    if (e.hasProperty("CBodyComponent.m_cellX")
        && e.hasProperty("m_hOwnerEntity")
        && (game.active()
            || game.startTick() < 0
                && unitFilters.opening(BattleProviders.entitySource(type), type)))
      tablesIn.newUnits.add(e.getHandle());
  }

  @OnEntityDeleted
  public void deleted(Entity e) {
    unitsIn.deleted(BattleProviders.entitySource(name(e)), e);
    if (game.active()) {
      tablesIn.deleted.add(e.getHandle());
      // A deletion may precede a launch with the same full handle in this packet.
      String unit = game.unitName(e);
      if ("npc_dota_thinker".equals(unit)) {
        Point point = position(e);
        if (point != null) tablesIn.removedThinkers.put(e.getHandle(), point);
      } else unitFilters.finalPosition(BattleProviders.distinctUnit(unit), unit, e);
    } else {
      world.objectives.remove(e.getHandle());
    }
  }

  @OnEntityUpdated(classPattern = ".*(?:Ability|Item).*")
  public void changed(Entity e, FieldPath[] paths, int count) {
    if (!game.active()) return;
    ButtonFields fields =
        tablesIn.buttonFields.computeIfAbsent(
            e.getDtClass(),
            x ->
                new ButtonFields(
                    e.getFieldPathForName("m_flChannelStartTime"),
                    e.getFieldPathForName("m_bAutoCastState"),
                    e.getFieldPathForName("m_bAltCastState")));
    for (int j = 0; j < count; j++) {
      if (paths[j].equals(fields.channel())) tablesIn.channelChanges.put(e.getHandle(), e);
      if (paths[j].equals(fields.auto())
          || paths[j].equals(fields.alt()) && buttonInput.changed(input.spell(e)))
        commands.autoChanges.add(e.getHandle());
    }
  }

  @OnMessage(skadistats.clarity.wire.shared.s2.proto.S2GameEvents.CMsgSosStartSoundEvent.class)
  public void sound(
      Context ctx, skadistats.clarity.wire.shared.s2.proto.S2GameEvents.CMsgSosStartSoundEvent m) {
    if (game.active()) unitsIn.sound(BattleProviders.soundSource(m.getSoundeventHash()), ctx, m);
  }

  private void modifierStart(Modifier m, int tick) throws IOException {
    int j = input.slot(m.parent());
    String ability = input.spell(input.entity(m.ability()));
    String owner = registry.observe(ability);
    String declared = BattleProviders.modifierSource(m.name());
    if (declared != null) registry.enable(declared);
    Cast c = castIndex.byAbility.get(m.ability());
    if (occurrence.consume(m, tick, j)) return;
    if (j >= 0) {
      if (c != null) occurrence.move(c.key(), m, tick, j, c);
      if (owner == null)
        owner = declared != null ? declared : c == null ? null : BattleCatalog.owner(c.key());
      occurrence.carrier(occurrence.known(owner), m, tick, j, c, ability);
      return;
    }
    if (!good(m.caster()) || !good(m.ability()) || m.isAura()) return;
    if (unitFilters.hidden(declared, m, tick)) return;
    Entity parent = input.entity(m.parent());
    String unit = game.unitName(parent);
    if (unitFilters.reserved(BattleProviders.distinctUnit(unit), unit)) return;
    if (c != null)
      occurrence.unit(occurrence.known(BattleCatalog.owner(c.key())), m, tick, c, parent, unit);
  }

  private void unitStart(int handle, int tick) throws IOException {
    if (input.slot(handle) >= 0) return;
    Entity e = input.entity(handle);
    if (e == null) return;
    String unit = game.unitName(e);
    String specific = input.definition(e);
    if (unitFilters.dedicated(BattleProviders.distinctUnit(specific), specific, e, tick)) return;
    unitFilters.identified(BattleProviders.distinctUnit(unit), unit, e, handle, tick);
    Area attached = areaRows.active.get(handle);
    if (attached != null) {
      if ((attached.evidence & BattleRules.SUMMON) != 0 && specific != null)
        attached.bindingName = journal.key(specific);
      return;
    }
    if (BattleRules.ward(specific)) {
      Cast c =
          unitFilters.placement(
              BattleProviders.distinctUnit(specific),
              specific,
              game.reference(e, "m_hOwnerEntity"),
              tick);
      if (c != null) unitFilters.createWard(c.key(), handle, specific, e, c);
    } else {
      String ability = rules.summon(unit, specific);
      if (ability != null) unitFilters.spawn(ability, ability, handle, e, tick, specific, unit);
    }
  }

  @OnMessage(CUserMsg_ParticleManager.class)
  public void particle(CUserMsg_ParticleManager m) {
    if (!game.active()) return;
    int id = m.getIndex();
    if (particlesIn.existing(id, m)) return;
    if (m.hasDestroyParticle()) {
      effects.endedParticles.add(id);
      return;
    }
    if (m.hasCreateParticle()) {
      var cr = m.getCreateParticle();
      String res = input.resource(cr.getParticleNameIndex());
      if (res.isEmpty() || effects.particles.size() >= 4096) return;
      String provider = particlesIn.provider(res);
      if (particlesIn.create(provider, res, id, m)) return;
      int owner = cr.getEntityHandle(), source = cr.getEntityHandleForModifiers();
      unitsIn.resource(BattleProviders.observedResource(res), res, owner);
      Particle created = new Particle(res, good(source) ? source : owner, owner);
      created.provider = provider;
      created.created = input.now;
      effects.particles.put(id, created);
    }
    particlesIn.observed(id, m);
    Particle p = effects.particles.get(id);
    if (p == null || p.used) return;
    p.dirty = true;
    particlesIn.control(p.provider, p, m);
  }

  @OnMessage(CDOTAUserMsg_TE_Projectile.class)
  public void projectile(CDOTAUserMsg_TE_Projectile m) {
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

  @OnMessage(CDOTAUserMsg_TE_ProjectileLoc.class)
  public void projectileAt(CDOTAUserMsg_TE_ProjectileLoc m) {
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

  @OnMessage(CDOTAUserMsg_DodgeTrackingProjectiles.class)
  public void dodge(CDOTAUserMsg_DodgeTrackingProjectiles m) {
    if (game.active())
      launchData.dodges.put(handle(input.index(m.getEntindex())), m.getAttacksOnly());
  }

  @OnMessage(CDOTAUserMsg_CreateLinearProjectile.class)
  public void linear(CDOTAUserMsg_CreateLinearProjectile m) {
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

  @OnMessage(CDOTAUserMsg_DestroyLinearProjectile.class)
  public void destroy(CDOTAUserMsg_DestroyLinearProjectile m) {
    if (game.active()) launchData.stops.add(m.getHandle());
  }

  private void updateConnections(int tick) throws IOException {
    for (var it = beams.legs.values().iterator(); it.hasNext(); ) {
      if (it.next().expire()) it.remove();
    }
    for (var it = beams.connecting.values().iterator(); it.hasNext(); ) {
      if (it.next().retire()) it.remove();
    }
    linkInput.afterActive(tick);
    // The two table entries can be delivered in either order.
    for (Modifier m : tablesIn.pendingMods) {
      if (m.caster() != m.parent() || tablesIn.endedMods.contains(m.serial())) continue;
      String key = BattleRules.connectionSource(m.name());
      if (key != null) linkInput.observed(key, m, tick, key);
    }
    if (beams.connecting.isEmpty()) return;
    for (Modifier m : tablesIn.pendingMods) {
      Connection s = beams.connecting.get(m.ability());
      if (s != null) s.inspect(m, tick);
    }
    for (var current : beams.connecting.values()) current.launches(tick);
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

  private void updateFlights() throws IOException {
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

  private void finishDisplacements() throws IOException {
    for (var it = forceIndex.displacements.values().iterator(); it.hasNext(); ) {
      Displacement d = it.next();
      if (controllers.displaced(d.cast().key(), d)) it.remove();
    }
  }

  private void endMotions(int tick) throws IOException {
    for (var it = forceIndex.forced.entrySet().iterator(); it.hasNext(); ) {
      var entry = it.next();
      Motion m = entry.getValue();
      if (controllers.ended(m.cast().key(), entry.getKey(), m, tick)) it.remove();
    }
    controllers.sampled();
  }

  private void updateChannels(int tick) throws IOException {
    for (Entity button : tablesIn.channelChanges.values()) {
      int id = button.getHandle();
      float value = real(n(button, "m_flChannelStartTime"), 0);
      if (!(value > 0)) {
        channelsIn.channelEnd(id);
        continue;
      }
      String k = input.spell(button);
      if (k != null) channelsIn.channelStart(channelsIn.owner(k), button, id, tick, k);
    }
    tablesIn.channelChanges.clear();
    for (int id : new ArrayList<>(channelRows.openChannels.keySet())) {
      Channel ch = channelRows.openChannels.get(id);
      channelsIn.ongoing(ch.cast().key(), id, ch);
    }
    channelsIn.afterButtons();
    for (int h : tablesIn.deleted) {
      channelsIn.channelEnd(h);
      castIndex.byAbility.remove(h);
    }
  }

  private void global(Log l) throws IOException {
    if (l.realTarget()) {
      int j = input.slot(l.target());
      if (j < 0) return;
      Point p = position(game.hero(j));
      List<Integer> lifeLog = actors.life.get(j);
      if (!lifeLog.isEmpty()
          && lifeLog.get(lifeLog.size() - 1) == 1
          && l.time() >= lifeLog.get(lifeLog.size() - 2)) {
        lifeLog.add(l.time());
        lifeLog.add(0);
      }
      boolean consumed = reports.deathFlag(l, j, p);
      journal.add(journal.globals, l.time(), consumed ? 1 : 0, j, x(p), y(p), l.tick());
      return;
    }
    boolean roshan = "npc_dota_roshan".equals(l.target());
    boolean tower = l.target().contains("_tower");
    int team = l.target().contains("goodguys") ? 2 : 3;
    Entity match = null;
    for (Entity e : world.objectives.values()) {
      String unit = game.unitName(e);
      if (roshan) {
        if (!l.target().equals(unit)) continue;
      } else {
        if (integer(n(e, "m_iTeamNum"), 0) != team
            || !name(e).contains(tower ? "Tower" : "Barracks")) continue;
        if (unit != null
            && (unit.contains("_tower") || BARRACKS.matcher(unit).matches())
            && !unit.equals(l.target())) continue;
      }
      if (integer(n(e, "m_iHealth"), -1) != 0
          || world.objectiveHealth.getOrDefault(e.getHandle(), 0) <= 0) continue;
      if (match != null) {
        match = null;
        journal.note("ambiguousObjective");
        break;
      }
      match = e;
    }
    Point p = position(match);
    journal.add(
        journal.globals,
        l.time(),
        roshan ? 4 : tower ? 2 : 3,
        input.slot(l.actor()),
        x(p),
        y(p),
        l.tick(),
        journal.key(l.target()));
  }

  private void recordLogs() throws IOException {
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
        case "death" -> global(l);
        case "modifier_add" -> {
          reports.addition(BattleProviders.modifierSource(l.name()), l);
        }
        case "damage", "heal" -> damageIn.hit(l);
      }
    }
    reports.contactsEnd();
    logbook.logs.clear();
  }

  private void finishPhases(int end, boolean closing) throws IOException {
    for (var it = copyRows.livePhases.values().iterator(); it.hasNext(); ) {
      Object[] row = it.next();
      if (lineage.phaseEnd((String) row[2], row, end, closing)) it.remove();
    }
  }

  private void replicaTick(int tick) throws IOException {
    lineage.begin(tick);
    for (Birth b : copyRows.births.values()) {
      Entity unit = input.entity(b.parent());
      if (lineage.reflection(b.parent())) continue;
      if (unit == null || input.slot(b.parent()) >= 0 || !awake(unit)) continue;
      int model = input.slot(integer(n(unit, "m_hReplicatingOtherHeroModel"), 0));
      if (lineage.original(b, unit)) continue;
      if (model < 0) continue;
      int owner = input.ownerSlot(unit);
      Replica creator = copyRows.copies.get(b.creator());
      int actor = creator == null ? input.slot(b.creator()) : creator.owner;
      if (actor < 0) continue;
      String skill = lineage.explicit(actor, model, owner, b, unit);
      if (skill == null && (actor != model || !lineage.implicit(actor, model, owner))) continue;
      if (owner < 0
          || integer(n(unit, "m_iTeamNum"), 0) != integer(n(game.hero(actor), "m_iTeamNum"), -1))
        continue;
      Replica old = copyRows.copies.get(b.parent());
      if (old != null && old.birth.serial() == b.serial()) continue;
      if (old != null) old.close(input.now);
      String source = game.heroName(actor);
      skill = lineage.assigned(source, actor, skill, b, unit);
      if (skill != null) source = BattleCatalog.owner(skill);
      lineage.record(source, actor, model, owner, skill, unit, tick, b);
    }
    copyRows.births.clear();
    copyRows.variants.clear();
    for (var it = copyRows.copies.values().iterator(); it.hasNext(); ) {
      Replica r = it.next();
      Entity unit = input.entity(r.birth.parent());
      if (r.update(unit)) it.remove();
    }
  }

  private void updateObjects(int tick) throws IOException {
    objectsIn.beforeLinks(tick);
    updateConnections(tick);
    objectsIn.afterLinks(tick);
    for (int serial : tablesIn.endedMods) {
      objectsIn.endSerial(serial);
      Object[] link = intervals.heroEffects.remove(serial);
      Modifier exact = intervals.timedMods.remove(serial);
      String origin = intervals.timingOwners.remove(serial);
      if (link != null)
        link[9] = exact == null ? input.now : tableEvents.endAt(origin, link, exact, tick);
      objectsIn.closed(serial, link, tick);
    }
    objectsIn.beforeModifiers(tick);
    for (Modifier m : tablesIn.pendingMods)
      if (!tablesIn.endedMods.contains(m.serial())) modifierStart(m, tick);
    objectsIn.afterModifiers(tick);
    if (!forceIndex.displacements.isEmpty()) finishDisplacements();
    objectsIn.beforeStates(tick);
    objectsIn.tracked(tick);
    objectsIn.beforeUnits(tick);
    objectsIn.pendingParticles(tick);
    for (int id : tablesIn.newUnits) unitStart(id, tick);
    objectsIn.visibility();
    objectsIn.beforeSampling(tick);
    for (Area z : areaRows.active.values()) if (!tablesIn.deleted.contains(z.parent)) z.sample();
    objectsIn.afterSampling(tick);
    particlesIn.arrivals();
    for (int id : effects.endedParticles) {
      objectsIn.particleRemoved(id);
      Particle p = effects.particles.get(id);
      if (p != null) particlesIn.destroy(p.provider, id, p);
      Area z = areaRows.particleAreas.remove(id);
      if (z != null) z.particleEnd();
    }
    objectsIn.beforeParticles(tick);
    // Some CPs arrive in a subsequent packet. Retain only the
    // creation window. A consumed instance cannot prove another cast.
    for (var it = effects.particles.entrySet().iterator(); it.hasNext(); ) {
      var pair = it.next();
      Particle p = pair.getValue();
      if (p.dirty && p.provider.equals("legacy")) {
        String exact = null;
        if (p.origin != null || BattleRules.attached(p.name)) {
          for (Area area : areaRows.active.values()) {
            if (rules.particle(p.name, area.cast.key())) {
              exact = area.cast.key();
              break;
            }
          }
          if (exact == null && p.rx > 0 && good(p.caster)) {
            for (var itCast = castIndex.recent.descendingIterator(); itCast.hasNext(); ) {
              Cast c = itCast.next();
              if (input.now - c.time() <= 3000
                  && c.source() == p.caster
                  && rules.particle(p.name, c.key())) {
                exact = c.key();
                break;
              }
            }
          }
        }
        if (exact != null) p.provider = particlesIn.identified(exact);
      }
      if (particlesIn.advance(p.provider, pair.getKey(), p, tick)) it.remove();
    }
    objectsIn.afterParticles(tick);
    // The last wave can be launched in the packet closing its thinker.
    // Keep its full identity through dispatch of all projectile starts.
    updateFlights();
    intervals.motionTimes.clear();
    for (Iterator<Area> it = areaRows.cloneBuffs.values().iterator(); it.hasNext(); ) {
      Area z = it.next();
      if (z.expireClone()) it.remove();
    }
    for (Iterator<Area> it = areaRows.beamAreas.values().iterator(); it.hasNext(); ) {
      Area z = it.next();
      if (z.expireBeam(tick)) it.remove();
    }
    // The strike particle often arrives in the very packet deleting
    // the warning thinker. Associate it before closing that interval.
    for (Iterator<Area> it = areaRows.active.values().iterator(); it.hasNext(); ) {
      Area z = it.next();
      if (z.expire()) it.remove();
    }
    objectsIn.regionsClosed(tick);
    endMotions(tick);
    objectsIn.afterMotions(tick);
    tablesIn.pendingMods.clear();
    tablesIn.endedMods.clear();
    tablesIn.newUnits.clear();
    effects.endedParticles.clear();
  }

  void tick(int t, int pickedUp, boolean synthetic) throws IOException {
    input.advance(millis(game.estimatedClock()), t);
    if (t == game.startTick()) for (String hero : game.heroNames()) registry.enable(hero);
    if (t == game.startTick()) cycle.openingSlots(t);
    slotsIn.announce(pickedUp);
    if (t == game.startTick()) tablesIn.pendingMods.addAll(tablesIn.modifiers.values());
    innates.tick(game, entities, input.slots, tablesIn.deleted, input.now);
    while (!commands.orders.isEmpty() && t - commands.orders.peekFirst().tick() > 200)
      commands.orders.removeFirst();
    while (!castIndex.recent.isEmpty() && input.now - castIndex.recent.peekFirst().time() > 10000) {
      Cast old = castIndex.recent.removeFirst();
      markers.flashes.remove(old.id());
      cycle.retire(old.key(), old.id());
    }
    cycle.opening(t, pickedUp, synthetic);
    cycle.beforeLogs(t);
    recordLogs();
    if (!copyRows.livePhases.isEmpty()) finishPhases(input.now, false);
    cycle.beforeCopies(t);
    if (lineage.running()) replicaTick(t);
    cycle.afterLogs(t, synthetic);
    intervals.stateTimes.clear();
    actions(t);
    updateChannels(t);
    cycle.afterChannels();
    updateObjects(t);
    cycle.beforePositions(synthetic);
    for (int j = 0; j < 10; j++) {
      Entity e = game.hero(j);
      Point p = position(e);
      List<Integer> log = actors.life.get(j);
      if (!game.active()) trimAfter(log, 2, input.now);
      int alive = integer(n(e, "m_iHealth"), 0) > 0 ? 1 : 0;
      boolean change = log.isEmpty() || log.get(log.size() - 1) != alive;
      if (change) {
        log.add(input.now);
        log.add(alive);
      }
      if ((alive == 1
              && ((t & 1) == 0
                  || actors.instantCuts.contains(j)
                  || actors.paths[j].oldMask != game.mask(j)))
          || change
          || !game.active())
        actors.paths[j].at(
            input.now,
            actors.next(j, p),
            game.mask(j),
            change || actors.instantCuts.contains(j) || alive == 0);
      actors.previous[j] = p;
      actors.previousHeroHandle[j] = handle(e);
      actors.previousHeroAlive[j] = alive == 1;
      actors.previousHeroMask[j] = game.mask(j);
      slotsIn.read(e, j, p, t, pickedUp);
    }
    cycle.positionsRecorded(t);
    slotsIn.clear();
    actors.clearPacket();
    for (int h : tablesIn.deleted) {
      world.objectives.remove(h);
      world.objectiveHealth.remove(h);
    }
    for (Entity e : world.objectives.values())
      world.objectiveHealth.put(e.getHandle(), integer(n(e, "m_iHealth"), 0));
    tablesIn.deleted.clear();
    tablesIn.removedThinkers.clear();
  }

  Map<String, Object> finish(List<Object> events) throws IOException {
    ending.openBeforeChannels();
    channelsIn.observed(journal, events, rules);
    ending.openBeforeAreas();
    for (Area z : areaRows.active.values()) {
      z.evidence |= BattleRules.CLIPPED;
      z.finish(input.now + 1);
    }
    for (Area z : areaRows.cloneBuffs.values()) {
      z.evidence |= BattleRules.CLIPPED;
      z.finish(input.now + 1);
    }
    for (Area z : areaRows.beamAreas.values()) {
      z.evidence |= BattleRules.CLIPPED;
      z.finish(input.now + 1);
    }
    for (Area z : areaRows.particleAreas.values()) {
      z.truncateParticle();
    }
    // Projectiles already in flight stay visible through the last
    // observed tick. A clipped segment supplies no evidence of a hit.
    for (var pair : effects.particles.entrySet()) {
      Particle p = pair.getValue();
      particlesIn.clipped(p.provider, pair.getKey(), p);
    }
    for (Tracking f : travel.tracking.values()) f.finish(input.now + 1, 5);
    for (var entry : travel.linear.entrySet()) {
      rays.clip(travel.linearSources.get(entry.getKey()), entry.getValue());
    }
    ending.openAfterFlights();
    List<Object> tracks = new ArrayList<>();
    for (Path p : actors.paths) tracks.add(p.data);
    Map<String, Object> out = new LinkedHashMap<>();
    ending.origins(out);
    finishPhases(input.now + 1, true);
    for (Replica r : copyRows.copies.values()) r.close(input.now + 1);
    ending.transitions(out);
    if (!markers.replicas.isEmpty()) out.put("replicas", markers.replicas);
    if (!markers.phases.isEmpty()) out.put("phases", markers.phases);
    // Append innate names after the existing dictionaries are complete.
    List<Object[]> passives = new ArrayList<>();
    for (BattleInnates.Span s : innates.finish(input.now + 1)) {
      int ability = journal.key(s.key()), state = journal.key(s.modifier());
      if (ability < 0 || state < 0) {
        journal.note("unknownInnate");
        continue;
      }
      journal.add(
          passives,
          s.start(),
          Math.min(input.now + 1, s.end()),
          s.slot(),
          s.hero(),
          s.handle(),
          ability,
          state,
          s.serial(),
          s.count());
    }
    ending.earlyStatuses(out);
    ending.lastTracked();
    ending.lateStatuses(out);
    out.put("version", 1);
    out.put("names", new ArrayList<>(journal.names.keySet()));
    ending.unitRows(out);
    ending.lastRows(out);
    if (!passives.isEmpty()) out.put("innates", passives);
    ending.openAfterInnates();
    ending.visibility();
    ending.beforeConnections(out);
    for (Connection s : beams.connecting.values()) s.close(input.now + 1, true);
    for (var leg : beams.legs.values()) leg.close(input.now + 1, true);
    if (!beams.connections.isEmpty()) out.put("connections", beams.connections);
    ending.targetRows(out);
    out.put("casts", journal.casts);
    out.put("regions", journal.regions);
    out.put("flights", journal.flights);
    if (!journal.actions.isEmpty()) out.put("actions", journal.actions);
    out.put("moves", journal.moves);
    out.put("channels", journal.channels);
    out.put("links", journal.links);
    ending.observedMarks(out);
    if (!markers.swaps.isEmpty()) out.put("swaps", markers.swaps);
    out.put("hits", journal.hits);
    out.put("globals", journal.globals);
    out.put("life", actors.life);
    Map<String, Object> audit = new TreeMap<>(journal.diagnostics);
    ending.diagnostic(audit);
    audit.put("unassigned", new ArrayList<>(journal.unknown.values()));
    out.put("paths", tracks);
    out.put("shields", journal.shields);
    out.put("diagnostics", audit);
    return out;
  }
}
