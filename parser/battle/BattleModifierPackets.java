package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.processor.entities.*;
import skadistats.clarity.wire.dota.common.proto.DOTAModifiers.CDOTAModifierBuffTableEntry;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;

/** Table slots, serial replacement and dispatch of observations with complete handles. */
final class BattleModifierPackets {
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleInnates innates;
  private final BattleRegistry registry;
  private final BattleInput input;
  private final BattleCastIndex castIndex;
  private final BattleStatusInput tablesIn;
  private final BattleCopyIndex copyRows;
  private final BattleIntervals intervals;
  private final BattleMotionIndex forceIndex;
  private final BattleReleases releases;
  private final BattleObjectEvents objectsIn;
  private final BattleTableEvents tableEvents;
  private final BattleModifierEvents occurrence;
  private final BattleUnitEvents unitFilters;
  private final BattleCopyEvents lineage;

  BattleModifierPackets(BattleRegistry registry) {
    this.game = registry.require(BattleFeed.class);
    this.rules = registry.require(BattleRules.class);
    this.innates = registry.require(BattleInnates.class);
    this.registry = registry;
    this.input = registry.require(BattleInput.class);
    this.castIndex = registry.require(BattleCastIndex.class);
    this.tablesIn = registry.require(BattleStatusInput.class);
    this.copyRows = registry.require(BattleCopyIndex.class);
    this.intervals = registry.require(BattleIntervals.class);
    this.forceIndex = registry.require(BattleMotionIndex.class);
    this.releases = registry.require(BattleReleases.class);
    this.objectsIn = registry.require(BattleObjectEvents.class);
    this.tableEvents = registry.require(BattleTableEvents.class);
    this.occurrence = registry.require(BattleModifierEvents.class);
    this.unitFilters = registry.require(BattleUnitEvents.class);
    this.lineage = registry.require(BattleCopyEvents.class);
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
    tablesIn.recordEndpoint(k, entry);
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

  void flush(int tick) throws IOException {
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
  }

  void reset() {
    tablesIn.clearEndpoints();
    intervals.timedMods.clear();
    intervals.timingOwners.clear();
    intervals.motionTimes.clear();
    tablesIn.removedThinkers.clear();
    tablesIn.modifiers.clear();
    tablesIn.pendingMods.clear();
    tablesIn.endedMods.clear();
    intervals.heroEffects.clear();
  }

  void opening() {
    tablesIn.pendingMods.addAll(tablesIn.modifiers.values());
  }

  void clearTimes() {
    intervals.stateTimes.clear();
  }

  void clearPacket() {
    tablesIn.clearEndpoints();
    tablesIn.pendingMods.clear();
    tablesIn.endedMods.clear();
    tablesIn.newUnits.clear();
  }

  void releases() {
    tablesIn.deleted.clear();
    tablesIn.removedThinkers.clear();
  }
}
