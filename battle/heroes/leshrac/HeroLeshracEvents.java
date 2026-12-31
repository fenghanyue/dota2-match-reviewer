package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.wire.dota.common.proto.DOTAModifiers.CDOTAModifierBuffTableEntry;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;
import skadistats.clarity.wire.shared.demo.proto.DemoUserMessages.CUserMsg_ParticleManager;

/** Match-local evidence and event handlers for leshrac. */
final class HeroLeshracEvents {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattleCastIndex castIndex;
  private final BattleStatusInput tablesIn;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleParticles effects;
  private final BattleRegions areaRows;
  private final BattleIntervals intervals;
  private final BattleMarkers markers;
  private final BattleAttributes traits;
  private final BattleUnitEvents unitFilters;

  static void install(BattleRegistry registry) {
    new HeroLeshracEvents(registry);
  }

  private HeroLeshracEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    castIndex = registry.require(BattleCastIndex.class);
    tablesIn = registry.require(BattleStatusInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    effects = registry.require(BattleParticles.class);
    areaRows = registry.require(BattleRegions.class);
    intervals = registry.require(BattleIntervals.class);
    markers = registry.require(BattleMarkers.class);
    traits = registry.require(BattleAttributes.class);
    unitFilters = registry.require(BattleUnitEvents.class);
    registry.require(BattleCycle.class).reset.on("leshrac", 0, this::reset);
    registry.require(BattleCycle.class).beforeLogs.on("leshrac", 30, this::beforeLogs);
    registry.require(BattleCycle.class).afterLogs.on("leshrac", 30, this::afterLogs);
    registry.require(BattleCompletion.class).origins.on("leshrac", 20, this::origins);
    registry.require(BattleLogEvents.class).combat.on("leshrac", 0, this::combat, "damage");
    registry.require(BattleTableEvents.class).early.on("leshrac", this::early);
    registry.require(BattleModifierEvents.class).carrier.on("leshrac", this::carrier);
    registry.require(BattleModifierEvents.class).unit.on("leshrac", this::unit);
    registry.require(BattleParticleEvents.class).control.on("leshrac", this::control);
  }

  // Leshrac, 7.42. Defilement reads the total, including fractional
  // attribute gains. Particle radii already include BOTH kinds of bonus.
  private static final String EARTH = "leshrac_split_earth",
      EDICT = "leshrac_diabolic_edict",
      LIGHTNING = "leshrac_lightning_storm",
      NIHIL = "leshrac_greater_lightning_storm",
      DECREPIFY = "modifier_leshrac_decrepify",
      BOLT_FX = "leshrac_lightning_bolt";
  private int leshrac = -1, earthStart = -1, earthMask, talentBoltAt = -1;
  private final Map<Integer, Float> earlyEdicts = new HashMap<>();

  private record LeshracAura(Modifier m, String key, int start, int radius, int vis, int normal) {}

  private final Map<Integer, LeshracAura> leshracAuras = new LinkedHashMap<>();

  private record BoltEnd(int at, int handle, int slot, Point point, int mask, boolean automatic) {}

  private final List<BoltEnd> boltEnds = new ArrayList<>();

  private int leshracRadius(int source, int base) {
    if (base <= 0) return 0;
    Entity unit = input.entity(source);
    Number flags = n(unit, "m_nUnitState64");
    // PASSIVES_DISABLED (7.42). Viper Strike disables Defilement.
    if (flags != null && (flags.longValue() & (1L << 30)) != 0)
      return base + HeroLeshracDefinition.INSTANCE.areaBonus(traits, source);
    float intel = real(n(unit, "m_flIntellectTotal"), -1);
    if (intel < 0 || intel > 3000) return 0;
    return base
        + HeroLeshracDefinition.INSTANCE.areaBonus(traits, source)
        + Math.round(.6f * intel);
  }

  private void splitEarth(Particle impact) throws IOException {
    if (impact.origin == null
        || impact.rx <= 0
        || impact.rx > 4000
        || impact.rx != impact.ry
        || impact.ry != impact.rz) return;
    // The spell can land on empty ground. The impact particle itself,
    // not a damage count, ends the current warning. Prefer log time.
    int at = eventTime("damage", EARTH);
    Area z = null, due = null;
    int matches = 0;
    for (Area a : areaRows.active.values()) {
      if (!EARTH.equals(a.cast.key())
          || a.cast.source() != impact.caster
          || a.center == null
          || !a.center.near(impact.origin)
          || at <= a.from) continue;
      z = a;
      matches++;
      // A fresh cast can overlap a Shard repeat at the same point.
      // Use timing only to disambiguate an observed impact, allowing
      // two server ticks of skew. Never create a wave from the clock.
      if (Math.abs(at - a.from - a.normal) <= 70) {
        if (due != null) return;
        due = a;
      }
    }
    if (matches > 1) z = due;
    if (z == null) return;
    z.evidence |= BattleRules.PARTICLE | BattleRules.SIZE | BattleRules.WAVE | BattleRules.SPECIAL;
    z.measured = impact.rx;
    z.residual = Math.round(z.center.distance(impact.origin) * 1000);
    z.activated = at;
    z.waves.addAll(List.of(at, z.center.ix(), z.center.iy(), Math.round(impact.rx)));
    if (z.radius == 0) {
      z.radius = Math.round(impact.rx);
      z.radiusAt = at;
    }
    areaRows.active.remove(z.parent);
    z.finish(at);
    impact.used = true;
    // Shard creates a separate CP1 for the next radius only on the
    // first two impacts. Never pre-schedule either of the repeats.
    if ((z.cast.flags() & 4) == 0 || tablesIn.endedMods.contains(z.serial)) return;
    for (Particle p : effects.particles.values())
      if (p.age == 0
          && !p.used
          && p.caster == impact.caster
          && p.name.equals(EARTH + "_aoe")
          && impact.origin.near(p.origin)
          && p.ry == 0
          && p.rz == 0
          && Math.abs(p.rx - impact.rx - 45) < .05) {
        Area next =
            areaRows.begin(
                z.cast,
                z.parent,
                z.serial,
                at,
                5000,
                z.center,
                BattleRules.ENTITY
                    | BattleRules.PARTICLE
                    | BattleRules.SIZE
                    | BattleRules.SPECIAL
                    | BattleRules.WARNING
                    | BattleRules.SECONDARY);
        next.radius = next.expected = Math.round(p.rx);
        next.firstMask = input.mask(input.entity(z.parent));
        areaRows.active.put(z.parent, next);
        p.used = true;
        break;
      }
  }

  // CP0 is above the first victim, then at the preceding strike's
  // position. CP1 binds this victim and provides its hit position. A
  // missing or ambiguous predecessor must never bridge two distant hits.
  private void lightningBolt(Particle p, Entity hero) throws IOException {
    if (p.origin == null || p.end == null || !good(p.victim)) return;
    Entity victim = input.entity(p.victim);
    int source = handle(hero), target = input.slot(p.victim), vis = input.mask(victim);
    // A dying unit can still relay a bolt without taking damage.
    // Keep that particle as an endpoint but never synthesize a hit.
    Integer log = intervals.stateTimes.get("bolt" + input.definition(victim));
    int at = log != null && Math.abs(log - input.now) <= 80 ? log : input.now;
    BoltEnd prev = null;
    if (!good(p.owner) && p.origin.near(p.end)) {
      Cast c = castIndex.closest(LIGHTNING, source, 0, 340);
      // A queued order can refer to the next creep. Only supersede it
      // with a bound non-hero particle and matching cast + damage logs.
      boolean confirmed = target < 0 && log != null && log == at;
      boolean manual =
          c != null
              && (c.flags() & 256) == 0
              && at - c.time() >= 180
              && (c.target() == p.victim
                  || (!good(c.target()) || confirmed) && input.sameSource(c.targetName(), victim));
      boolean automatic = talentBoltAt >= 0 && input.now - talentBoltAt <= 80;
      if (manual == automatic) return;
      if (automatic) talentBoltAt = -1;
      prev =
          new BoltEnd(
              at,
              source,
              leshrac,
              position(hero),
              input.mask(hero) & (manual ? c.mask() : 15),
              automatic);
    } else if (p.owner == p.victim) {
      for (BoltEnd b : boltEnds)
        if (at - b.at >= 180 && at - b.at <= 320 && p.origin.near(b.point)) {
          if (prev != null) return;
          prev = b;
        }
    }
    if (prev == null || prev.point == null) return;
    for (BoltEnd b : boltEnds) if (b.at == at && b.handle == p.victim) return;
    phase(
        at,
        at + 1,
        leshrac,
        LIGHTNING,
        p.victim,
        target,
        prev.point,
        p.end,
        vis & prev.mask & input.mask(hero),
        prev.handle,
        prev.slot + 1 + (prev.automatic ? 16 : 0));
    boltEnds.add(new BoltEnd(at, p.victim, target, p.end, vis, prev.automatic));
  }

  private void closeLeshracAuras(int tick, boolean closing) throws IOException {
    for (var it = leshracAuras.values().iterator(); it.hasNext(); ) {
      LeshracAura a = it.next();
      Modifier m = a.m;
      if (!closing
          && !tablesIn.endedMods.contains(m.serial())
          && !tablesIn.deleted.contains(m.parent())) continue;
      int end =
          closing ? input.now + 1 : statusTime(tick, leshrac, leshrac, m.name(), false, input.now);
      phase(
          a.start, end, leshrac, a.key, m.parent(), leshrac, null, null, a.vis, a.normal, a.radius);
      it.remove();
    }
  }

  private void leshracTick(int tick) throws IOException {
    Entity hero = game.hero(leshrac);
    int source = handle(hero);
    if (rules.enabled(EARTH)) {
      Entity button = game.reference(hero, "m_vecAbilities." + SHORT[0]);
      boolean preparing =
          Boolean.TRUE.equals(p(button, "m_bInAbilityPhase")) && EARTH.equals(input.spell(button));
      if (preparing && earthStart < 0) {
        earthStart = input.now;
        earthMask = input.mask(hero);
      }
      if (!preparing && earthStart >= 0) {
        Cast c = castIndex.byAbility.get(handle(button));
        boolean cast =
            c != null && c.tick() == tick && c.source() == source && EARTH.equals(c.key());
        if (good(source))
          phase(
              earthStart,
              cast ? c.time() : input.now,
              leshrac,
              EARTH,
              source,
              leshrac,
              null,
              null,
              earthMask,
              700,
              cast ? 1 : 0);
        earthStart = -1;
      }
      for (Particle p : effects.particles.values())
        if (p.age == 0 && p.caster == source && EARTH.equals(p.name)) splitEarth(p);
    }
    if (rules.enabled(LIGHTNING)) {
      // Unlike a hand cast, the talent starts a native storm on the
      // Nova owner and strikes immediately or one packet later.
      for (Modifier m : tablesIn.pendingMods)
        if (m.parent() == source
            && m.caster() == source
            && m.name().equals("modifier_" + LIGHTNING)
            && LIGHTNING.equals(input.spell(input.entity(m.ability())))
            && castIndex
                .talents
                .getOrDefault(source, Set.of())
                .contains("special_bonus_unique_leshrac_pulse_nova_lightning")) {
          Cast c = castIndex.byAbility.get(m.ability());
          if (c != null && c.tick() == tick) continue;
          for (Modifier active : tablesIn.modifiers.values())
            if (active.parent() == source
                && active.caster() == source
                && active.name().equals("modifier_leshrac_pulse_nova")) talentBoltAt = input.now;
        }
      if (!boltEnds.isEmpty()) boltEnds.removeIf(b -> input.now - b.at > 400);
      for (Particle p : effects.particles.values())
        if (p.age == 0 && BOLT_FX.equals(p.name)) lightningBolt(p, hero);
    }
    closeLeshracAuras(tick, false);
    for (Modifier m : tablesIn.pendingMods)
      if (m.caster() == source
          && m.parent() == source
          && !tablesIn.endedMods.contains(m.serial())) {
        String key =
            m.name().equals("modifier_" + EDICT)
                ? EDICT
                : m.name().equals(DECREPIFY + "_aura") ? NIHIL : null;
        if (key == null
            || !rules.enabled(key)
            || !key.equals(input.spell(input.entity(m.ability())))) continue;
        int start = statusTime(tick, leshrac, leshrac, m.name(), true, input.now);
        int radius = leshracRadius(source, key.equals(EDICT) ? 450 : 550);
        Cast c = castIndex.byAbility.get(m.ability());
        int vis = input.mask(hero) & (c != null && c.tick() == tick ? c.mask() : 0);
        // A live pre-horn Edict keeps its remaining lifetime but does
        // not add a new cast or a new eight-second timer at the horn.
        int normal = m.duration();
        if (tick == game.startTick() && key.equals(EDICT)) {
          Float born = earlyEdicts.get(m.serial());
          normal = born == null ? 0 : Math.max(0, normal + millis(born - game.startTime()));
        }
        leshracAuras.put(m.serial(), new LeshracAura(m, key, start, radius, vis, normal));
      }
  }

  private void reset() {
    leshrac = -1;
    earthStart = talentBoltAt = -1;
    boltEnds.clear();
    leshracAuras.clear();
    earlyEdicts.clear();
  }

  private void beforeLogs(int t) throws IOException {
    if (t == game.startTick()) leshrac = input.slot("leshrac");
  }

  private void afterLogs(int t, boolean synthetic) throws IOException {
    if (leshrac >= 0) leshracTick(t);
  }

  private void origins(Map<String, Object> out) throws IOException {
    closeLeshracAuras(input.packetTick, true);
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
    if (game.active() && realActor && "leshrac".equals(actor) && type.equals("damage")) {
      if (EARTH.equals(k)) intervals.stateTimes.put("damage" + EARTH, input.logTime(e));
      if (LIGHTNING.equals(k)) intervals.stateTimes.put("bolt" + target, input.logTime(e));
    }
  }

  private boolean early(String k, CDOTAModifierBuffTableEntry entry) {
    if (("modifier_" + EDICT).equals(k) && entry.hasCreationTime())
      earlyEdicts.put(entry.getSerialNum(), entry.getCreationTime());
    return ("modifier_" + EDICT).equals(k);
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
    if (!thinker) evidence |= BattleRules.SUMMON;
    // Unit-bound objects live until their own removal. Auxiliary
    // modifiers (e.g. health pips) need not live for the whole spell.
    int serial = thinker ? m.serial() : 0;
    if (rules.auxiliary(c.key(), m.name())) return;
    Area z = areaRows.begin(c, m.parent(), serial, start, m.duration(), position(parent), evidence);
    if (leshrac >= 0
        && c.slot() == leshrac
        && c.tick() == tick
        && EARTH.equals(c.key())
        && rules.enabled(EARTH)
        && m.name().equals("modifier_" + EARTH + "_thinker")) {
      z.radius = z.expected = leshracRadius(c.source(), c.radius());
      z.normal = 350;
      z.evidence |= BattleRules.WARNING | BattleRules.SPECIAL;
      if (z.radius > 0) z.evidence |= BattleRules.SIZE;
    }
    areaRows.active.put(m.parent(), z);
  }

  private void control(Particle p, CUserMsg_ParticleManager m) {
    if (m.hasUpdateParticleTransform()) {
      var cp = m.getUpdateParticleTransform();
      int i = cp.getControlPoint();
      if (!cp.hasPosition()) return;
      var v = cp.getPosition();
      if (i == 0) {
        p.origin = world(v.getX(), v.getY());
        p.startZ = v.getZ();
      }
      if (i == 1) {
        p.end = world(v.getX(), v.getY());
        p.endZ = v.getZ();
      }
      if (i == 3) p.axis = world(v.getX(), v.getY());
      if (i == 2 && v.getX() == v.getY()) p.width = v.getX();
      if (i == BattleRules.radiusPoint(p.name)) {
        p.rx = v.getX();
        p.ry = v.getY();
        p.rz = v.getZ();
      }
    } else if (m.hasUpdateParticleEnt()) {
      var cp = m.getUpdateParticleEnt();
      if (cp.getControlPoint() == 1) {
        p.victim = cp.getEntityHandle();
        if (BOLT_FX.equals(p.name) && cp.hasFallbackPosition()) {
          var v = cp.getFallbackPosition();
          p.end = world(v.getX(), v.getY());
        }
      }
      if (cp.getControlPoint() == 3) p.chain = cp.getEntityHandle();
      if (cp.getControlPoint() == 0) {
        p.binding = cp.getEntityHandle();
        if (cp.hasFallbackPosition()) {
          var v = cp.getFallbackPosition();
          p.origin = world(v.getX(), v.getY());
        }
      }
    }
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

  private int eventTime(String type, String name) {
    Integer time = intervals.stateTimes.get(type + name);
    return time != null && Math.abs(time - input.now) <= 70 ? time : input.now;
  }

  private void phase(
      int from,
      int end,
      int actor,
      String skill,
      int handle,
      int target,
      Point origin,
      Point dest,
      int vis,
      int normal,
      int detail)
      throws IOException {
    if (actor < 0 || from < 0 || end <= from || !rules.enabled(skill)) return;
    journal.add(
        markers.phases,
        from,
        end,
        actor,
        journal.key(skill),
        handle,
        target,
        x(origin),
        y(origin),
        x(dest),
        y(dest),
        vis,
        normal,
        detail);
  }
}
