package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;

/** Match-local evidence and event handlers for lycan. */
final class HeroLycanEvents {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattleCastIndex castIndex;
  private final BattleStatusInput tablesIn;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleRegions areaRows;
  private final BattleIntervals intervals;
  private final BattleUnitEvents unitFilters;

  static void install(BattleRegistry registry) {
    new HeroLycanEvents(registry);
  }

  private HeroLycanEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    castIndex = registry.require(BattleCastIndex.class);
    tablesIn = registry.require(BattleStatusInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    areaRows = registry.require(BattleRegions.class);
    intervals = registry.require(BattleIntervals.class);
    unitFilters = registry.require(BattleUnitEvents.class);
    registry.require(BattleReleases.class).flags.on("lycan", this::flags);
    registry.require(BattleRegions.class).register("lycan", Region::new);
    registry.require(BattleModifierEvents.class).consume.on("lycan", 100, this::consume);
    registry.require(BattleModifierEvents.class).carrier.on("lycan", this::carrier);
    registry.require(BattleModifierEvents.class).unit.on("lycan", this::unit);
    registry.require(BattleUnitEvents.class).spawn.on("lycan", this::spawn);
    registry.require(BattleTableEvents.class).endAt.on("lycan", this::endAt);
  }

  private static final String WOLVES = "lycan_summon_wolves",
      HOWL = "lycan_howl",
      WOLF_BITE = "lycan_wolf_bite",
      SHIFT = "lycan_shapeshift",
      WOLF_FORM = "modifier_" + SHIFT,
      WOLF_PREP = WOLF_FORM + "_transform";
  static final int HOWL_DAY = 1 << 24, HOWL_NIGHT = 1 << 25, HOWL_OVERRIDE = 1 << 26;

  // The networked solar clock is a fraction of a full day, quantized
  // to 16 bits. Darkness and other temporary overrides take precedence.
  static int howlScope(
      int clock, float dawn, float dusk, Boolean darkness, Boolean night, Boolean day) {
    if (darkness == null || night == null || day == null || day && (darkness || night)) return 0;
    if (darkness || night) return HOWL_NIGHT | HOWL_OVERRIDE;
    if (day) return HOWL_DAY | HOWL_OVERRIDE;
    if (clock < 0 || clock > 65535 || !(dawn >= 0 && dawn < dusk && dusk < 1)) return 0;
    return clock >= (int) (dawn * 65535) && clock < (int) (dusk * 65535) ? HOWL_DAY : HOWL_NIGHT;
  }

  static int howlScope(Entity rules) {
    return howlScope(
        integer(n(rules, "m_pGameRules.m_iNetTimeOfDay"), -1),
        real(n(rules, "m_pGameRules.m_flDaytimeStart"), -1),
        real(n(rules, "m_pGameRules.m_flNighttimeStart"), -1),
        (Boolean) p(rules, "m_pGameRules.m_bIsNightstalkerNight"),
        (Boolean) p(rules, "m_pGameRules.m_bIsTemporaryNight"),
        (Boolean) p(rules, "m_pGameRules.m_bIsTemporaryDay"));
  }

  // The transition is a separate modifier, absent from the combat
  // log. Its removal need not mean the hero actually transformed.
  private void wolfShift(Modifier m, int tick) throws IOException {
    // Bite applies the caster's Shapeshift ability to the ally.
    // Keep the source cast and native modifier distinct.
    if (!SHIFT.equals(input.spell(input.entity(m.ability())))) return;
    Cast c =
        m.parent() == m.caster()
            ? castIndex.byAbility.get(m.ability())
            : castIndex.closest(WOLF_BITE, m.caster(), 0, 1800);
    boolean prep = WOLF_PREP.equals(m.name());
    if (m.isAura()
        || c == null
        || c.slot() < 0
        || c.source() != m.caster()
        || !rules.enabled(c.key())
        || (c.flags() & (1 | 32)) != 0
        || !"lycan".equals(game.heroName(c.slot()))
        || !(SHIFT.equals(c.key())
            ? m.parent() == c.source()
            : WOLF_BITE.equals(c.key()) && m.parent() == c.target())
        || (prep ? c.tick() != tick : Math.abs(c.time() - input.now) > 1800)) return;
    int target = input.slot(m.parent());
    if (target >= 0) {
      if (prep) {
        Object[] link =
            a(
                c.time(),
                target,
                journal.key(m.name()),
                c.slot(),
                m.aura(),
                m.serial(),
                m.parent(),
                m.caster(),
                journal.key(c.key()),
                -1,
                m.duration(),
                c.ability(),
                input.mask(input.entity(m.parent())),
                c.id());
        journal.add(journal.links, link);
        intervals.heroEffects.put(m.serial(), link);
        intervals.register("lycan", m);
      }
      return; // the hero's successful form is already in events
    }
    // A Bear or a second hero body must keep its own path even
    // when its combat-log name matches a selected hero.
    if (!WOLF_BITE.equals(c.key()) || !good(m.parent()) || !awake(input.entity(m.parent()))) return;
    Area z =
        areaRows.begin(
            c,
            m.parent(),
            m.serial(),
            Math.max(input.now, c.time()),
            m.duration(),
            position(input.entity(m.parent())),
            BattleRules.ENTITY | BattleRules.SPECIAL | BattleRules.CLONE_BUFF);
    z.bindingName = journal.key(m.name());
    areaRows.cloneBuffs.put(m.serial(), z);
  }

  private int flags(Log l) {
    int flags = 0;
    if (HOWL.equals(l.name()) && rules.enabled(HOWL)) flags |= howlScope(game.rules());
    return flags;
  }

  private final class Region extends Area {
    Region(Cast cast, int parent, int serial, int start, int duration, Point center, int flags) {
      super(game.profile, "lycan", input.now, cast, parent, serial, start, duration, center, flags);
      if ((flags & BattleRules.SUMMON) != 0
          && start - cast.time() > 100
          && BattleRules.initialGroup(cast.key())) evidence |= BattleRules.SECONDARY;
      if (rules.enabled(cast.key())) {
        if (BattleRules.delay(cast.key()) > 0) {
          evidence |= BattleRules.WARNING;
          activated = start + BattleRules.delay(cast.key());
        }
      }
    }

    // Reuse the unit's position and visibility stream. Health and
    // invisibility change less often and belong to this handle only.
    void wolfVitals(Entity unit) throws IOException {
      int hp = integer(n(unit, "m_iHealth"), 0), max = integer(n(unit, "m_iMaxHealth"), 0);
      if (hp <= 0 || max < hp || max > 32768) return;
      Number state = n(unit, "m_nUnitState64");
      int stealth = state == null ? 0 : (state.longValue() & UNIT_INVISIBLE) != 0 ? 2 : 1;
      int time = Math.max(from, input.now);
      if (!game.active()) trimAfter(waves, 4, time);
      int i = waves.size();
      if (i > 0 && waves.get(i - 3) == hp && waves.get(i - 2) == max && waves.get(i - 1) == stealth)
        return;
      if (i > 0 && waves.get(i - 4) == time) waves.subList(i - 4, i).clear();
      else journal.point();
      waves.add(time);
      waves.add(hp);
      waves.add(max);
      waves.add(stealth);
    }

    @Override
    void onSample() throws IOException {
      Entity parentEntity = input.entity(parent);
      if (parentEntity == null) return;
      if (WOLVES.equals(cast.key()) && (evidence & BattleRules.SUMMON) != 0)
        wolfVitals(parentEntity);
      Point p =
          (evidence & BattleRules.FOLLOW) != 0
              ? position(input.entity(cast.target()))
              : position(parentEntity);
      int vis = input.mask(parentEntity);
      if (p == null) return;
      append(journal, game, input.now, p, vis);
    }

    @Override
    void onEnd(int end, int castId) throws IOException {
      int packetEnd = end;
      if (center == null || end <= from || observed >= end) {
        journal.note("noAreaPosition");
        return;
      }
      if (WOLVES.equals(cast.key())) {
        trimAfter(waves, 4, end - 1);
        trimAfter(changes, 4, end - 1);
      }
      write(journal, end, castId, rules.shape(cast.key()), packetEnd, cast.clickError(center));
    }

    @Override
    void particleEnd() throws IOException {
      int end = input.now;
      finish(end);
    }

    @Override
    void truncate() throws IOException {
      evidence |= BattleRules.CLIPPED;
      finish(input.now + 1);
    }

    private boolean expireClone() throws IOException {
      if (tablesIn.endedMods.contains(serial)
          || tablesIn.deleted.contains(parent)
          || integer(n(input.entity(parent), "m_iHealth"), 1) == 0) {
        finish(input.now);
        return true;
      }
      sample();
      return false;
    }

    @Override
    boolean onPacketEnd(BattleRegions.Phase phase, int tick) throws IOException {
      if (phase == BattleRegions.Phase.CLONE) return expireClone();
      if ((serial != 0 && tablesIn.endedMods.contains(serial))
          || tablesIn.deleted.contains(parent)
          || serial == 0 && integer(n(input.entity(parent), "m_iHealth"), 1) == 0) {
        finish(input.now);
        return true;
      }
      return false;
    }

    @Override
    void truncateParticle() throws IOException {
      if (axisEnd != null && normal > input.now - from) {
        evidence |= BattleRules.CLIPPED;
        finish(input.now + 1);
      } else journal.note("particleNoEnd");
    }
  }

  private boolean consume(Modifier m, int tick, int j) throws IOException {
    if (WOLF_PREP.equals(m.name()) || WOLF_FORM.equals(m.name())) {
      wolfShift(m, tick);
      return true;
    }
    return false;
  }

  private static final long UNIT_INVISIBLE = 1L << 7;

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
    // The combat clock can lead the spawn packet by one tick.
    // On resummon, wait for creation of the new handles.
    if (WOLVES.equals(c.key())) start = Math.max(input.now, c.time());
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

  private int endAt(Object[] link, Modifier exact, int tick) {
    if (exact != null && WOLF_PREP.equals(exact.name()))
      return statusTime(tick, (int) link[1], (int) link[3], WOLF_FORM, true, input.now);
    return statusTime(tick, (int) link[1], (int) link[3], exact.name(), false, input.now);
  }

  private int statusTime(
      int tick, int target, int actor, String kind, boolean start, int fallback) {
    if (target < 0 || actor < 0) return fallback;
    if (!intervals.motionTimes.isEmpty()) {
      Integer t =
          intervals.motionTimes.get(
              new MotionStamp(game.heroName(actor), game.heroName(target), kind, start));
      if (t != null && t >= 0 && Math.abs(t - input.now) <= 80) return t;
    }
    for (int i = game.events().size() - 1; i >= 0; i--) {
      Object[] e = (Object[]) game.events().get(i);
      if ((int) e[0] != tick) break;
      if (kind.equals(e[5])
          && Objects.equals(game.heroName(actor), e[3])
          && Objects.equals(game.heroName(target), e[4])
          && (start ? "modifier_add" : "modifier_remove").equals(e[2])) {
        int t = millis(((Number) e[1]).doubleValue() - game.startTime());
        if (Math.abs(t - input.now) <= 80) return t;
      }
    }
    return fallback;
  }
}
