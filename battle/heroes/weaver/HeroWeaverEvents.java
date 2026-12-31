package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;

/** Match-local evidence and event handlers for weaver. */
final class HeroWeaverEvents {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattlePositions actors;
  private final BattleStatusInput tablesIn;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleRegions areaRows;
  private final BattleIntervals intervals;
  private final BattleUnitEvents unitFilters;

  static void install(BattleRegistry registry) {
    new HeroWeaverEvents(registry);
  }

  private HeroWeaverEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    actors = registry.require(BattlePositions.class);
    tablesIn = registry.require(BattleStatusInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    areaRows = registry.require(BattleRegions.class);
    intervals = registry.require(BattleIntervals.class);
    unitFilters = registry.require(BattleUnitEvents.class);
    registry.require(BattleReleases.class).accepted.on("weaver", this::accepted);
    registry
        .require(BattleCompletion.class)
        .beforeConnections
        .on("weaver", 10, this::beforeConnections);
    registry.require(BattleCycle.class).reset.on("weaver", 0, this::reset);
    registry.require(BattleObjectEvents.class).visibility.on("weaver", 10, this::visibility);
    registry.require(BattleModifierEvents.class).carrier.on("weaver", this::carrier);
    registry.require(BattleModifierEvents.class).unit.on("weaver", this::unit);
  }

  private static final String WEAVER_LAPSE = "weaver_time_lapse",
      WEAVER_ALLY = "weaver_time_lapse_ally",
      WEAVER_SHUKUCHI = "weaver_shukuchi",
      WEAVER_SWARM = "weaver_the_swarm",
      WEAVER_SHUKUCHI_MOD = "modifier_weaver_shukuchi",
      WEAVER_SWARM_MOD = "modifier_weaver_swarm_debuff";

  /**
   * Successful cast plus adjacent complete entity packets. The point on the cast row is often
   * already post-rewind, and a 5 s old sampled path is not evidence of where the server actually
   * placed the hero.
   */
  private void weaverRewind(Cast c, Log l, int recipient) throws IOException {
    if (!rules.enabled(c.key())
        || c.slot() < 0
        || !"weaver".equals(game.heroName(c.slot()))
        || (c.flags() & (1 | 32 | 128 | 256)) != 0
        || Math.abs(c.time() - input.now) > 70) return;
    boolean ally = WEAVER_ALLY.equals(c.key());
    int j = ally ? recipient : c.slot();
    if (j < 0
        || ally
            && (!l.realTarget()
                || c.slot() == j
                || !good(c.target())
                || (c.flags() & 2) == 0
                || !Objects.equals(game.team(c.slot()), game.team(j)))) return;
    Entity unit = game.hero(j);
    int h = handle(unit);
    if (!good(h)
        || ally && h != c.target()
        || h != actors.previousHeroHandle[j]
        || !actors.previousHeroAlive[j]
        || integer(n(unit, "m_iHealth"), 0) <= 0) return;
    Point from = actors.previous[j], to = position(unit);
    if (from == null || to == null) return;
    int at = Math.max(input.now, c.time());
    // Even a stationary use can restore vitals. Preserve the witnessed
    // landing but leave the decision to omit a tiny arrow to the viewer.
    journal.add(
        journal.moves,
        at,
        at,
        c.id(),
        j,
        x(from),
        y(from),
        x(to),
        y(to),
        actors.previousHeroMask[j] & input.mask(unit));
    if (from.distance(to) >= 48) actors.instantCuts.add(j);
  }

  private void accepted(Cast c, Log l, Entity unit, int target, Point at) throws IOException {
    if (WEAVER_LAPSE.equals(c.key()) || WEAVER_ALLY.equals(c.key())) weaverRewind(c, l, target);
  }

  private void beforeConnections(Map<String, Object> out) throws IOException {
    Integer shukuchiId = journal.names.get(WEAVER_SHUKUCHI_MOD),
        swarmId = journal.names.get(WEAVER_SWARM_MOD);
    if (shukuchiId != null || swarmId != null)
      for (Object[] row : intervals.heroEffects.values()) {
        if (row[2].equals(shukuchiId) || row[2].equals(swarmId)) row[9] = input.now + 1;
      }
  }

  private static final long UNIT_INVISIBLE = 1L << 7;

  private record Stealth(Modifier modifier, int start, int slot, Cast walk) {}

  private final Map<Integer, Stealth> stealth = new HashMap<>();

  private void reset() {
    stealth.clear();
  }

  private void visibility() throws IOException {
    for (var it = stealth.entrySet().iterator(); it.hasNext(); ) {
      var entry = it.next();
      int serial = entry.getKey();
      Stealth state = entry.getValue();
      Modifier m = state.modifier;
      Entity hero = game.hero(state.slot);
      if (tablesIn.endedMods.contains(serial)
          || m.parent() != handle(hero)
          || integer(n(hero, "m_iHealth"), 0) <= 0) {
        it.remove();
        Object[] previous = intervals.heroEffects.remove(serial);
        if (previous != null) previous[9] = input.now;
        continue;
      }
      Number flags = n(hero, "m_nUnitState64");
      boolean invisible = flags != null && (flags.longValue() & UNIT_INVISIBLE) != 0;
      Object[] current = intervals.heroEffects.get(serial);
      if (invisible && current == null) {
        Object[] row =
            a(
                input.now,
                state.slot,
                journal.key(m.name()),
                state.slot,
                m.aura(),
                serial,
                m.parent(),
                m.caster(),
                journal.key(WEAVER_SHUKUCHI),
                -1,
                Math.max(0, state.start + m.duration() - input.now),
                m.ability(),
                input.mask(hero));
        journal.add(journal.links, row);
        intervals.heroEffects.put(serial, row);
      } else if (!invisible && current != null) {
        current[9] = input.now;
        intervals.heroEffects.remove(serial);
      }
    }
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
    int casterSlot = input.slot(m.caster());
    boolean weaver = casterSlot >= 0 && "weaver".equals(game.heroName(casterSlot));
    if (weaver
        && WEAVER_SHUKUCHI_MOD.equals(m.name())
        && m.caster() == m.parent()
        && WEAVER_SHUKUCHI.equals(ability)
        && rules.enabled(WEAVER_SHUKUCHI)) {
      if (n(input.entity(m.parent()), "m_nUnitState64") != null) {
        journal.diagnostics.put("weaverShukuchiNative", 1);
        stealth.put(m.serial(), new Stealth(m, input.now, j, null));
      }
      return;
    }
    boolean weaverSwarm =
        weaver
            && WEAVER_SWARM_MOD.equals(m.name())
            && m.caster() != m.parent()
            && WEAVER_SWARM.equals(ability)
            && rules.enabled(WEAVER_SWARM);
    if (weaverSwarm) journal.diagnostics.put("weaverSwarmNative", 1);
    if (switched
        || weaverSwarm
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
      if (weaverSwarm) {
        row = Arrays.copyOf(row, 13);
        row[12] = input.mask(input.entity(m.parent()));
      }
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
    if (!thinker) evidence |= BattleRules.SUMMON;
    // Unit-bound objects live until their own removal. Auxiliary
    // modifiers (e.g. health pips) need not live for the whole spell.
    int serial = thinker ? m.serial() : 0;
    if (rules.auxiliary(c.key(), m.name())) return;
    Area z = areaRows.begin(c, m.parent(), serial, start, m.duration(), position(parent), evidence);
    areaRows.active.put(m.parent(), z);
  }
}
