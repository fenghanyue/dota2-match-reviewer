package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.wire.dota.common.proto.DOTAModifiers.CDOTAModifierBuffTableEntry;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;

/** Match-local evidence and event handlers for clinkz. */
final class HeroClinkzEvents {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattleCastIndex castIndex;
  private final BattleStatusInput tablesIn;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleRegions areaRows;
  private final BattleIntervals intervals;
  private final BattleChannelIndex channelRows;
  private final BattleUnitEvents unitFilters;
  private final BattleChannelEvents channelsIn;

  static void install(BattleRegistry registry) {
    new HeroClinkzEvents(registry);
  }

  private HeroClinkzEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    castIndex = registry.require(BattleCastIndex.class);
    tablesIn = registry.require(BattleStatusInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    areaRows = registry.require(BattleRegions.class);
    intervals = registry.require(BattleIntervals.class);
    channelRows = registry.require(BattleChannelIndex.class);
    unitFilters = registry.require(BattleUnitEvents.class);
    channelsIn = registry.require(BattleChannelEvents.class);
    registry.require(BattleRegions.class).register("clinkz", Region::new);
    registry.require(BattleCycle.class).reset.on("clinkz", 0, this::reset);
    registry
        .require(BattleCompletion.class)
        .openBeforeAreas
        .on("clinkz", 60, this::openBeforeAreas);
    registry.require(BattleLogEvents.class).specialHit.on("clinkz", this::specialHit);
    registry.require(BattleLogEvents.class).storeAttack.on("clinkz", this::storeAttack);
    registry.require(BattleTableEvents.class).refresh.on("clinkz", this::refresh);
    registry.require(BattleObjectEvents.class).visibility.on("clinkz", 0, this::visibility);
    registry.require(BattleCompletion.class).visibility.on("clinkz", 0, this::lastVisibility);
    registry.require(BattleUnitEvents.class).reserved.on("clinkz", this::reserved);
    registry.require(BattleModifierEvents.class).carrier.on("clinkz", this::carrier);
    registry.require(BattleModifierEvents.class).unit.on("clinkz", this::unit);
    registry.require(BattleChannelEvents.class).channelStart.on("clinkz", this::channelStart);
    registry.require(BattleChannelEvents.class).close.on("clinkz", this::close);
    registry.require(BattleChannelEvents.class).mode.on("clinkz", this::mode);
    registry.require(BattleUnitEvents.class).dedicated.on("clinkz", this::dedicated);
    registry.require(BattleLogEvents.class).contactsBegin.on("clinkz", 0, this::contactsBegin);
    registry.require(BattleTableEvents.class).endAt.on("clinkz", this::endAt);
  }

  private static final String SKELETON_WALK = "clinkz_wind_walk",
      BURNING_ARMY = "clinkz_burning_army",
      BARRAGE = "clinkz_burning_barrage",
      SHRED_ARMOR = "modifier_clinkz_infernal_shred_armor_piercing",
      SKELETON_ARCHER = "npc_dota_clinkz_skeleton_archer",
      WALK_STATE = "modifier_" + SKELETON_WALK;
  private final Map<Integer, Integer> shredTargets = new LinkedHashMap<>();
  private final List<Log> barrageDamage = new ArrayList<>();

  private void skeletonArcher(Entity unit, int tick) {
    int owner = handle(game.reference(unit, "m_hOwnerEntity"));
    Point point = position(unit);
    if (input.slot(owner) < 0
        || point == null
        || integer(n(unit, "m_iTeamNum"), -1) != integer(n(input.entity(owner), "m_iTeamNum"), 0))
      return;
    Modifier m = null;
    for (Modifier mod : tablesIn.pendingMods)
      if (mod.parent() == unit.getHandle()
          && mod.caster() == owner
          && ("modifier_" + BURNING_ARMY).equals(mod.name())
          && mod.duration() > 0
          && !mod.isAura()) {
        if (m != null) return;
        m = mod;
      }
    if (m == null || !SKELETON_WALK.equals(input.spell(input.entity(m.ability())))) return;
    // In 7.42 even the Scepter archers carry Skeleton Walk's ability
    // handle. The real army starts at the thinker's exact position;
    // its final archer arrives in the packet removing that thinker.
    Cast c = null;
    for (Area z : areaRows.active.values())
      if (BURNING_ARMY.equals(z.cast.key())
          && z.cast.source() == owner
          && (z.evidence & BattleRules.SUMMON) == 0
          && z.center != null
          && z.serial > 0) {
        if (z.cast.tick() == tick && !point.near(z.center)) continue;
        if (c != null) return;
        c = z.cast;
      }
    if (c == null || c.tick() != tick)
      for (Stealth s : stealth.values())
        if (s.walk != null
            && s.walk.ability() == m.ability()
            && s.walk.source() == owner
            && tablesIn.endedMods.contains(s.modifier.serial())) {
          c = s.walk;
          break;
        }
    if (c == null || !rules.enabled(c.key())) return;
    Area z =
        areaRows.begin(
            c,
            m.parent(),
            m.serial(),
            input.now,
            m.duration(),
            point,
            BattleRules.ENTITY | BattleRules.SPECIAL | BattleRules.SUMMON);
    z.bindingName = journal.key(SKELETON_ARCHER);
    areaRows.active.putIfAbsent(m.parent(), z);
  }

  // Creep names need not be unique. Match a complete group only when
  // the same owner's armor changes in this packet identify exactly the
  // logged victims. Never choose between different damage values.
  private void barrageHits() throws IOException {
    for (var entry : shredTargets.entrySet()) {
      int h = entry.getKey(), source = entry.getValue(), actor = input.slot(source);
      Entity unit = input.entity(h);
      if (unit == null || input.slot(h) >= 0 || actor < 0 || !"clinkz".equals(game.heroName(actor)))
        continue;
      String type = input.definition(unit);
      int team = integer(n(unit, "m_iTeamNum"), 0);
      if (BattleCreeps.kind(name(unit), type, team, false) < 0) continue;
      Log hit = null;
      int count = 0;
      boolean unique = true;
      for (Log l : barrageDamage)
        if (l.target().equals(type)) {
          if (hit != null) {
            if (l.time() != hit.time() || l.mask() != hit.mask()) {
              count = 0;
              break;
            }
            if (l.amount() != hit.amount()) unique = false;
          }
          hit = l;
          count++;
        }
      if (count == 0) continue;
      for (var other : shredTargets.entrySet())
        if (other.getValue() == source
            && type.equals(input.definition(input.entity(other.getKey())))) count--;
      Point at = position(unit);
      if (count == 0 && at != null)
        journal.add(
            journal.hits,
            hit.time(),
            journal.key(BARRAGE),
            actor,
            -1,
            hit.mask() & input.mask(unit),
            at.ix(),
            at.iy(),
            hit.tick(),
            h,
            unique ? hit.amount() : 0,
            hit.category(),
            actor,
            hit.flags(),
            -1);
    }
  }

  private final class Region extends Area {
    Region(Cast cast, int parent, int serial, int start, int duration, Point center, int flags) {
      super(
          game.profile, "clinkz", input.now, cast, parent, serial, start, duration, center, flags);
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

    @Override
    void onSample() throws IOException {
      Entity parentEntity = input.entity(parent);
      if (parentEntity == null) return;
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
      write(journal, end, castId, rules.shape(cast.key()), packetEnd, cast.clickError(center));
    }

    @Override
    void particleEnd() throws IOException {
      int end = input.now;
      finish(end);
    }

    @Override
    boolean expireClone() throws IOException {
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
    boolean expireBeam(int tick) throws IOException {
      if (!tablesIn.endedMods.contains(serial) && !tablesIn.deleted.contains(parent)) return false;
      finish(input.now);
      return true;
    }

    @Override
    boolean expire() throws IOException {
      if ((serial != 0 && tablesIn.endedMods.contains(serial))
          || tablesIn.deleted.contains(parent)
          || ((serial == 0
                  || ((evidence & BattleRules.SUMMON) != 0
                      && (SKELETON_WALK.equals(cast.key()) || BURNING_ARMY.equals(cast.key()))))
              && integer(n(input.entity(parent), "m_iHealth"), 1) == 0)) {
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

  private void reset() {
    shredTargets.clear();
    barrageDamage.clear();
    stealth.clear();
  }

  private void openBeforeAreas() throws IOException {
    for (Channel ch : channelRows.openChannels.values())
      if (BARRAGE.equals(ch.cast().key()) && rules.enabled(BARRAGE) && input.now >= ch.start())
        journal.add(
            journal.channels,
            ch.start(),
            input.now + 1,
            ch.cast().id(),
            ch.normal(),
            ch.cast().ability(),
            0,
            0,
            -3,
            x(ch.cast().click()),
            y(ch.cast().click()));
  }

  private boolean specialHit(
      CombatLogEntry e,
      String type,
      String actor,
      String target,
      String k,
      boolean realActor,
      boolean realTarget) {
    return type.equals("damage")
        && BARRAGE.equals(k)
        && rules.enabled(k)
        && !realTarget
        && realActor
        && "clinkz".equals(actor)
        && e.isSpellGeneratedAttack()
        && !e.isTargetIllusion()
        && target != null
        && e.hasValue()
        && e.getValue() > 0;
  }

  private void storeAttack(Log log) {
    if (barrageDamage.size() < 1024) barrageDamage.add(log);
  }

  private boolean refresh(int id, String k, CDOTAModifierBuffTableEntry entry, Modifier old) {
    if (entry != null
        && SHRED_ARMOR.equals(k)
        && good(entry.getParent())
        && good(entry.getCaster())
        && rules.enabled(BARRAGE)) shredTargets.put(entry.getParent(), entry.getCaster());
    return false;
  }

  private static final long UNIT_INVISIBLE = 1L << 7;

  private record Stealth(Modifier modifier, int start, int slot, Cast walk) {}

  private final Map<Integer, Stealth> stealth = new HashMap<>();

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
      if (state.walk != null) {
        if (current == null || flags == null) continue;
        int phase = (int) current[13];
        if (invisible && phase == -1) current[13] = Math.max(state.start, input.now);
        // Pulverize or Assassinate can temporarily force visibility.
        // Keep the same serial and split out the revealed segment
        // (-2); only the modifier removal ends the entire walk.
        else if (invisible && phase == -2 || !invisible && phase >= 0) {
          current[9] = input.now;
          Object[] next =
              a(
                  input.now,
                  state.slot,
                  journal.key(m.name()),
                  state.slot,
                  m.aura(),
                  serial,
                  m.parent(),
                  m.caster(),
                  journal.key(SKELETON_WALK),
                  -1,
                  Math.max(0, m.duration() - (input.now - state.start)),
                  m.ability(),
                  input.mask(hero),
                  invisible ? input.now : -2);
          journal.add(journal.links, next);
          intervals.heroEffects.put(serial, next);
        }
        continue;
      }
    }
  }

  private void lastVisibility() throws IOException {
    for (Stealth s : stealth.values())
      if (s.walk != null) {
        Object[] link = intervals.heroEffects.get(s.modifier.serial());
        if (link != null) link[9] = input.now + 1;
      }
  }

  private boolean reserved(String unit) {
    // Strafe buffs old archers. Only unitStart can establish a birth,
    // after all the packet's thinkers have been registered.
    if (SKELETON_ARCHER.equals(unit)
        && (rules.enabled(SKELETON_WALK) || rules.enabled(BURNING_ARMY))) return true;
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
    if (WALK_STATE.equals(m.name())
        && m.parent() == m.caster()
        && !m.isAura()
        && "clinkz".equals(game.heroName(j))
        && SKELETON_WALK.equals(ability)
        && rules.enabled(ability)
        && c != null
        && c.source() == m.caster()
        && c.tick() == tick
        && ability.equals(c.key())) {
      int start = statusTime(tick, j, j, m.name(), true, c.time());
      // [13] is the first native invisible packet. An interrupted
      // fade can end with -1; never fill in a nominal delay.
      Object[] link =
          a(
              start,
              j,
              journal.key(m.name()),
              j,
              m.aura(),
              m.serial(),
              m.parent(),
              m.caster(),
              journal.key(ability),
              -1,
              m.duration(),
              m.ability(),
              input.mask(input.entity(m.parent())),
              -1);
      journal.add(journal.links, link);
      intervals.heroEffects.put(m.serial(), link);
      intervals.register("clinkz", m);
      stealth.put(m.serial(), new Stealth(m, start, j, c));
      return;
    }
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
    if (!thinker) evidence |= BattleRules.SUMMON;
    // Unit-bound objects live until their own removal. Auxiliary
    // modifiers (e.g. health pips) need not live for the whole spell.
    int serial = thinker ? m.serial() : 0;
    if (rules.auxiliary(c.key(), m.name())) return;
    Area z = areaRows.begin(c, m.parent(), serial, start, m.duration(), position(parent), evidence);
    areaRows.active.put(m.parent(), z);
  }

  private void channelStart(Entity button, int id, int tick, String k) throws IOException {
    Cast c = castIndex.byAbility.get(id);
    if (c == null || !c.key().equals(k) || input.now - c.time() > 200)
      c = castIndex.closest(k, handle(game.reference(button, "m_hCaster")), id, 200);
    if (c == null) {
      journal.note("unmatchedChannel");
      return;
    }
    Channel old = channelRows.openChannels.get(id);
    if (old != null && old.cast() == c) return;
    channelsIn.channelEnd(id);
    int normal = BattleCatalog.channel(k, c.level());
    channelRows.openChannels.put(id, new Channel(c.time(), c, normal, null, input.packet()));
  }

  private void close(int handle, Channel ch) throws IOException {
    int end = input.now;
    if (end <= ch.start()) return;
    Point dest = null;
    if (BARRAGE.equals(ch.cast().key()) && rules.enabled(BARRAGE) && ch.cast().click() != null)
      journal.add(
          journal.channels,
          ch.start(),
          end,
          ch.cast().id(),
          ch.normal(),
          handle,
          0,
          0,
          0,
          x(ch.cast().click()),
          y(ch.cast().click()));
    else
      journal.add(
          journal.channels, ch.start(), end, ch.cast().id(), ch.normal(), handle, x(dest), y(dest));
  }

  private void mode(int handle, int source, int j, int tick, String k, Entity button)
      throws IOException {
    if (k == null || handle(input.findButton(game.hero(j), k)) != handle) return;
    if (p(button, "m_bAutoCastState") instanceof Boolean on)
      journal.add(
          journal.actions, input.now, journal.key(k), j, source, handle, on ? 1 : 0, -1, tick, 0);
  }

  private boolean dedicated(String specific, Entity e, int tick) throws IOException {
    if (SKELETON_ARCHER.equals(specific)
        && (rules.enabled(SKELETON_WALK) || rules.enabled(BURNING_ARMY))) {
      skeletonArcher(e, tick);
      return true;
    }
    return false;
  }

  private void contactsBegin() throws IOException {
    if (!barrageDamage.isEmpty()) {
      barrageHits();
      barrageDamage.clear();
    }
    shredTargets.clear();
  }

  private int endAt(Object[] link, Modifier exact, int tick) {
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
