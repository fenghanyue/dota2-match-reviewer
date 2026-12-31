package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;

/** Match-local evidence and event handlers for zuus. */
final class HeroZuusEvents {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattleCombatLog logbook;
  private final BattleCastIndex castIndex;
  private final BattleStatusInput tablesIn;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleParticles effects;
  private final BattleRegions areaRows;
  private final BattleIntervals intervals;
  private final BattleUnitEvents unitFilters;

  static void install(BattleRegistry registry) {
    new HeroZuusEvents(registry);
  }

  private HeroZuusEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    logbook = registry.require(BattleCombatLog.class);
    castIndex = registry.require(BattleCastIndex.class);
    tablesIn = registry.require(BattleStatusInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    effects = registry.require(BattleParticles.class);
    areaRows = registry.require(BattleRegions.class);
    intervals = registry.require(BattleIntervals.class);
    unitFilters = registry.require(BattleUnitEvents.class);
    registry.require(BattleCycle.class).reset.on("zuus", 0, this::reset);
    registry.require(BattleLogEvents.class).combat.on("zuus", 0, this::combat, "damage");
    registry.require(BattleCycle.class).afterActions.on("zuus", 0, this::afterActions);
    registry.require(BattleCycle.class).beforeLogs.on("zuus", 0, this::lightningHands);
    registry.require(BattleModifierEvents.class).carrier.on("zuus", this::carrier);
    registry.require(BattleModifierEvents.class).unit.on("zuus", this::unit);
    registry.require(BattleUnitEvents.class).spawn.on("zuus", this::spawn);
  }

  // A normal cast and a Shard proc both deal Arc Lightning damage. Only
  // attribute a proc when the first bolt is bound to the two real heroes
  // of a simultaneous attack. Bounces and hand casts keep their own facts.
  private void lightningHands(int tick) throws IOException {
    if (strikes.isEmpty() || !rules.enabled("zuus_lightning_hands")) return;
    for (Log l : logbook.logs) {
      if (!"zuus_arc_lightning".equals(l.name())
          || !l.type().equals("damage")
          || (l.flags() & 512) == 0
          || !l.realActor()
          || !l.realTarget()
          || l.tick() != tick) continue;
      int j = input.slot(l.actor()), victim = input.slot(l.target());
      if (j < 0 || victim < 0 || j == victim) continue;
      int source = handle(game.hero(j)), target = handle(game.hero(victim));
      if (!good(source) || !good(target) || !game.hasUpgrade(source, false)) continue;
      int attacks = 0, bolts = 0, events = 0;
      for (Strike strike : strikes)
        if (strike.type == 2
            && strike.time == l.time()
            && strike.source == j
            && strike.target == victim) attacks++;
      if (attacks != 1) continue;
      for (Log event : logbook.logs)
        if ("zuus_arc_lightning".equals(event.name()) && l.actor().equals(event.actor())) events++;
      if (events != 1) continue;
      for (Particle p : effects.particles.values())
        if (p.age == 0
            && p.caster == source
            && p.binding == source
            && p.victim == target
            && p.name.equals("zuus_arc_lightning_head")) bolts++;
      if (bolts != 1) continue;
      Entity button = input.findButton(game.hero(j), "zuus_lightning_hands");
      if (button == null || integer(n(button, "m_iLevel"), 0) <= 0) continue;
      for (Modifier m : tablesIn.modifiers.values())
        if (m.parent() == source
            && m.caster() == source
            && m.ability() == handle(button)
            && m.name().equals("modifier_zuus_lightning_hands")) {
          journal.add(
              journal.actions,
              l.time(),
              journal.key("zuus_lightning_hands"),
              j,
              source,
              m.ability(),
              2,
              victim,
              tick,
              0);
          break;
        }
    }
  }

  private record Strike(int time, int source, int target, int type) {}

  private final List<Strike> strikes = new ArrayList<>();

  private void reset() {
    strikes.clear();
  }

  private void combat(
      int t,
      CombatLogEntry e,
      String type,
      String actor,
      String target,
      String k,
      boolean realActor,
      boolean realTarget) {
    if (game.active() && e.hasValue()) {
      if (type.equals("damage")
          && realActor
          && realTarget
          && e.getValue() > 0
          && strikes.size() < 1024) {
        int kind = k == null && e.hasDamageCategory() && e.getDamageCategory() == 1 ? 2 : 0;
        if (kind != 0)
          strikes.add(new Strike(input.logTime(e), input.slot(actor), input.slot(target), kind));
      }
    }
  }

  private void afterActions(int tick) throws IOException {
    strikes.clear();
  }

  private void carrier(Modifier m, int tick, int j, Cast c, String ability) throws IOException {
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
    if (!thinker && !c.key().equals("zuus_cloud")) evidence |= BattleRules.SUMMON;
    // Unit-bound objects live until their own removal. Auxiliary
    // modifiers (e.g. health pips) need not live for the whole spell.
    int serial = thinker ? m.serial() : 0;
    if (rules.auxiliary(c.key(), m.name())) return;
    Area z = areaRows.begin(c, m.parent(), serial, start, m.duration(), position(parent), evidence);
    areaRows.active.put(m.parent(), z);
  }

  private void spawn(String ability, int handle, Entity e, int tick, String specific, String unit)
      throws IOException {
    Entity owner = game.reference(e, "m_hOwnerEntity");
    if (owner == null) return;
    Cast c = castIndex.closest(ability, owner.getHandle(), 0, 2000);
    if (c == null || BattleRules.samePacketSpawn(ability) && c.tick() != tick) return;
    int life = 0;
    Area z =
        areaRows.begin(
            c,
            handle,
            0,
            Math.max(c.time(), input.now),
            life,
            position(e),
            BattleRules.ENTITY | BattleRules.SUMMON);
    if (specific != null) z.bindingName = journal.key(specific);
    areaRows.active.put(handle, z);
  }
}
