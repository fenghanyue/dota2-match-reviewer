package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import skadistats.clarity.model.*;

/** Match-local evidence and event handlers for elder_titan. */
final class HeroElderTitanEvents {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleRegions areaRows;
  private final BattleIntervals intervals;
  private final BattleUnitEvents unitFilters;

  static void install(BattleRegistry registry) {
    new HeroElderTitanEvents(registry);
  }

  private HeroElderTitanEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    areaRows = registry.require(BattleRegions.class);
    intervals = registry.require(BattleIntervals.class);
    unitFilters = registry.require(BattleUnitEvents.class);
    registry.require(BattleUnitEvents.class).hidden.on("elder_titan", this::hidden);
    registry.require(BattleModifierEvents.class).carrier.on("elder_titan", this::carrier);
    registry.require(BattleModifierEvents.class).unit.on("elder_titan", this::unit);
  }

  private boolean hidden(Modifier m, int tick) throws IOException {
    // The spirit can live for the entire match, hidden on its owner
    // between uses. A return may be well outside the cast match window.
    if (m.name().equals("modifier_elder_titan_ancestral_spirit_hidden")) {
      Area spirit = areaRows.active.get(m.parent());
      if (spirit != null
          && spirit.cast.key().equals("elder_titan_ancestral_spirit")
          && spirit.cast.source() == m.caster()
          && spirit.cast.ability() == m.ability()) {
        areaRows.active.remove(m.parent());
        spirit.finish(input.now);
      }
      return true;
    }
    return false;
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
    if (c.key().equals("elder_titan_ancestral_spirit")) {
      // An active modifier, its exact cast and the spirit owner's
      // handle also identify copies made by Morphling or Rubick.
      String specific = input.definition(parent);
      if (c.tick() != tick
          || !m.name().equals("modifier_elder_titan_ancestral_spirit")
          || !"npc_dota_elder_titan_ancestral_spirit".equals(specific)
          || !rules.enabled(c.key())
          || handle(game.reference(parent, "m_hOwnerEntity")) != m.caster()) return;
      Area prior = areaRows.active.get(m.parent());
      if (prior != null) {
        if (prior.cast == c) return;
        prior.finish(input.now);
      }
      Area spirit =
          areaRows.begin(
              c,
              m.parent(),
              m.serial(),
              Math.max(input.now, c.time()),
              m.duration(),
              position(parent),
              BattleRules.ENTITY | BattleRules.SUMMON | BattleRules.SPECIAL);
      spirit.bindingName = journal.key(specific);
      areaRows.active.put(m.parent(), spirit);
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
}
