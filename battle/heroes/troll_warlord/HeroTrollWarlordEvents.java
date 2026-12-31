package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;

/** Match-local evidence and event handlers for troll_warlord. */
final class HeroTrollWarlordEvents {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattleCastIndex castIndex;
  private final BattleStatusInput tablesIn;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleRegions areaRows;
  private final BattleIntervals intervals;
  private final BattleLinkIndex beams;
  private final BattleActors identity;
  private final BattleAttributes traits;
  private final BattleUnitEvents unitFilters;

  static void install(BattleRegistry registry) {
    new HeroTrollWarlordEvents(registry);
  }

  private HeroTrollWarlordEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    castIndex = registry.require(BattleCastIndex.class);
    tablesIn = registry.require(BattleStatusInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    areaRows = registry.require(BattleRegions.class);
    intervals = registry.require(BattleIntervals.class);
    beams = registry.require(BattleLinkIndex.class);
    identity = registry.require(BattleActors.class);
    traits = registry.require(BattleAttributes.class);
    unitFilters = registry.require(BattleUnitEvents.class);
    registry.require(BattleCycle.class).reset.on("troll_warlord", 0, this::reset);
    registry
        .require(BattleObjectEvents.class)
        .beforeStates
        .on("troll_warlord", 150, this::beforeStates);
    registry
        .require(BattleCompletion.class)
        .beforeConnections
        .on("troll_warlord", 90, this::beforeConnections);
    registry.require(BattleModifierEvents.class).carrier.on("troll_warlord", this::carrier);
    registry.require(BattleModifierEvents.class).unit.on("troll_warlord", this::unit);
  }

  // Charge and Tether identify both actors with modifiers. The status
  // called "charge_of_darkness_target" is on Spirit Breaker himself.
  // Only the vision modifier identifies the unit he actually pursues.
  private final Map<Integer, Area> trollAxes = new LinkedHashMap<>();
  private final Map<Integer, Endpoint> trollTrances = new LinkedHashMap<>();
  private final Map<Integer, Modifier> trollVision = new LinkedHashMap<>();

  private void updateTroll(int tick) throws IOException {
    if (rules.enabled("troll_warlord_battle_trance")) {
      for (int serial : tablesIn.endedMods) trollVision.remove(serial);
      // Same ability, caster and full entity handle; never use
      // display names, damage (including cleave) or proximity.
      for (Modifier m : tablesIn.pendingMods) {
        if (m.caster() == m.parent()
            && m.name().equals("modifier_" + "troll_warlord_battle_trance")
            && !m.isAura()
            && !tablesIn.endedMods.contains(m.serial())) {
          Cast c = castIndex.byAbility.get(m.ability());
          if (c != null
              && "troll_warlord_battle_trance".equals(c.key())
              && c.source() == m.caster()
              && c.slot() >= 0
              && "troll_warlord".equals(game.heroName(c.slot()))
              && Math.abs(c.tick() - tick) <= 2) {
            Endpoint old = trollTrances.put(m.ability(), new Endpoint(c, m.serial()));
            if (old != null) old.close(input.now, false);
            trollVision.values().removeIf(v -> v.ability() == m.ability());
          }
        }
      }
      if (!trollTrances.isEmpty()) {
        for (Modifier m : tablesIn.pendingMods) {
          Endpoint c = trollTrances.get(m.ability());
          if (c != null
              && m.caster() == c.cast.source()
              && m.caster() != m.parent()
              && !m.isAura()
              && !tablesIn.endedMods.contains(m.serial())
              && m.name().equals("modifier_" + "troll_warlord_battle_trance" + "_vision"))
            trollVision.put(m.serial(), m);
        }
        for (var it = trollTrances.values().iterator(); it.hasNext(); ) {
          Endpoint c = it.next();
          if (tablesIn.endedMods.contains(c.serial) || endedUnit(c.cast.source())) {
            c.close(input.now, false);
            it.remove();
            continue;
          }
          Modifier target = null;
          boolean ambiguous = false;
          for (Modifier v : trollVision.values()) {
            if (v.ability() != c.cast.ability()
                || v.caster() != c.cast.source()
                || endedUnit(v.parent())) continue;
            if (target != null && target.parent() != v.parent()) {
              ambiguous = true;
              break;
            }
            target = v;
          }
          // Repeated vision refreshes with new serials on the
          // same exact unit do not start a new leg or timer.
          if (ambiguous || target == null) {
            if (c.target != 0) c.close(input.now, false);
          } else if (c.target != target.parent()) c.attach(tick, target.parent(), target.serial());
        }
      }
      if (trollTrances.isEmpty()) trollVision.clear();
    }
    for (var it = trollAxes.values().iterator(); it.hasNext(); ) {
      Area z = it.next();
      if (tablesIn.endedMods.contains(z.serial) || endedUnit(z.parent)) {
        z.finish(input.now);
        it.remove();
      } else z.sample();
    }
  }

  private void reset() {
    trollTrances.clear();
    trollVision.clear();
    trollAxes.clear();
  }

  private void beforeStates(int tick) throws IOException {
    updateTroll(tick);
  }

  private void beforeConnections(Map<String, Object> out) throws IOException {
    for (Area z : trollAxes.values()) {
      z.evidence |= BattleRules.CLIPPED;
      z.finish(input.now + 1);
    }
    for (Endpoint s : trollTrances.values()) s.close(input.now + 1, true);
  }

  private void carrier(Modifier m, int tick, int j, Cast c, String ability) throws IOException {
    if (m.caster() == m.parent()
        && c != null
        && rules.enabled("troll_warlord_whirling_axes_melee")
        && c.source() == m.parent()
        && Math.abs(c.tick() - tick) <= 2
        && "troll_warlord_whirling_axes_melee".equals(c.key())
        && m.name().equals("modifier_" + "troll_warlord_whirling_axes_melee")
        && !m.isAura()
        && ("troll_warlord".equals(game.heroName(j)) || traits.stolenCast(c))) {
      Area axes =
          areaRows.begin(
              c,
              m.parent(),
              m.serial(),
              input.now,
              m.duration(),
              position(input.entity(m.parent())),
              BattleRules.ENTITY | BattleRules.SPECIAL | BattleRules.SIZE);
      axes.radius = traits.radius(c);
      if (axes.radius > 0) trollAxes.put(m.serial(), axes);
    }
    // The modifier's parent must be a selected hero. Do not count
    // illusions, wards, bears or the caster merely standing inside.
    String toggle = m.caster() == m.parent() && !m.isAura() ? rules.toggleSource(m.name()) : null;
    boolean switched =
        toggle != null
            && toggle.equals(input.spell(input.entity(m.ability())))
            && (tick == game.startTick()
                || c != null
                    && c.tick() == tick
                    && c.source() == m.parent()
                    && (c.flags() & 24) == 8
                    && toggle.equals(c.key()));
    if (switched
        || BattleRules.control(m.name())
        || m.isAura() && good(m.aura())
        || m.name().equals("modifier_stunned")
        || m.name().equals("modifier_teleporting")
        || m.name().contains("silence")
        || m.name().endsWith("_root")
        || m.name().endsWith("_hex")
        || m.name().endsWith("_black_king_bar_immune")
        || m.name().endsWith("_active")
        || (c != null
            && c.source() == m.parent()
            && c.source() == m.caster()
            && rules.selfBuff(c.key(), m.name()))) {
      Object[] row =
          a(
              input.now,
              j,
              journal.key(m.name()),
              input.slot(m.caster()),
              m.aura(),
              m.serial(),
              m.parent(),
              m.caster(),
              journal.key(ability),
              -1,
              m.duration(),
              m.ability());
      journal.add(journal.links, row);
      intervals.heroEffects.put(m.serial(), row);
    }
  }

  private void unit(Modifier m, int tick, Cast c, Entity parent, String unit) throws IOException {
    if (c == null || c.source() != m.caster() || input.now - c.time() > 4500) return;
    // A clone shares its roster name. Spirit Bear has its own name and
    // inventory. In both cases the carrier must own the self modifier.
    if (c.slot() < 0
        && m.caster() == m.parent()
        && input.now - c.time() < 100
        && rules.selfBuff(c.key(), m.name())) {
      Object[] use = journal.casts.get(c.id());
      int owner = (int) use[24];
      boolean clone = owner >= 0 && use[22].equals(owner);
      boolean spiritBear =
          owner >= 0 && identity.inventoryOwner(game.heroName(owner), owner, parent, unit, m, c);
      if (!clone && !spiritBear) return;
      Area z =
          areaRows.begin(
              c,
              m.parent(),
              m.serial(),
              Math.max(input.now, c.time()),
              m.duration(),
              position(parent),
              BattleRules.ENTITY | BattleRules.SPECIAL | BattleRules.CLONE_BUFF);
      z.bindingName = journal.key(m.name());
      areaRows.cloneBuffs.put(m.serial(), z);
      return;
    }
    boolean thinker =
        "npc_dota_thinker".equals(unit)
            || (unit == null
                && m.name().endsWith("_thinker")
                && BattleRules.sameCast(c.key(), m.name()));
    if (!thinker) {
      // An inherited buff can be attached before the summon's own
      // creation callback. It must never claim the unit's lifetime.
      String specific = input.definition(parent);
      if (BattleRules.ward(specific) || unitFilters.distinct(specific)) return;
      String creator = rules.summon(unit, specific);
      if (creator != null
          ? !creator.equals(c.key())
          : !BattleRules.mapObject(c.key(), unit, m.name())) return;
      if (handle(game.reference(parent, "m_hOwnerEntity")) != m.caster()) return;
    }
    // The last few units of a short throw are still in flight.
    int start = Math.abs(c.time() - input.now) <= 70 ? c.time() : input.now;
    Area old = areaRows.active.get(m.parent());
    if (old != null) {
      if (old.cast == c && m.name().equals("modifier_kill") && m.duration() > 0)
        old.normal = m.duration();
      return;
    }
    int evidence = BattleRules.ENTITY;
    if (!thinker) evidence |= BattleRules.SUMMON;
    // Unit-bound objects live until their own removal. Auxiliary
    // modifiers (e.g. health pips) need not live for the whole spell.
    int serial = thinker ? m.serial() : 0;
    if (rules.auxiliary(c.key(), m.name())) return;
    Area z = areaRows.begin(c, m.parent(), serial, start, m.duration(), position(parent), evidence);
    areaRows.active.put(m.parent(), z);
  }

  private final class Endpoint {
    final Cast cast;
    final int serial;
    int target, recipient, started, tick, targetSlot, marker;

    Endpoint(Cast c, int serial) {
      cast = c;
      this.serial = serial;
    }

    void close(int end, boolean clipped) throws IOException {
      if (target != 0 && end > started) {
        journal.add(
            beams.connections,
            started,
            end,
            cast.id(),
            target,
            targetSlot,
            serial,
            recipient,
            tick,
            marker,
            clipped ? 1 : 0);
      }
      target = 0;
    }

    void attach(int t, int handle, int status) throws IOException {
      // A new target can arrive a packet before the previous one's
      // modifier is removed. Retire the old leg at the switch.
      close(input.now, false);
      target = handle;
      recipient = status;
      tick = t;
      targetSlot = input.slot(handle);
      started = Math.max(input.now, cast.time());
      marker = 0;
    }
  }

  private boolean endedUnit(int h) {
    return tablesIn.deleted.contains(h) || integer(n(input.entity(h), "m_iHealth"), 0) <= 0;
  }
}
