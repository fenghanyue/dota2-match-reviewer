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

/** Match-local evidence and event handlers for lina. */
final class HeroLinaEvents {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattleCastIndex castIndex;
  private final BattleStatusInput tablesIn;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleParticles effects;
  private final BattleRegions areaRows;
  private final BattleIntervals intervals;
  private final BattleAttributes traits;
  private final BattleUnitEvents unitFilters;
  private final BattleHitEvents damageIn;

  static void install(BattleRegistry registry) {
    new HeroLinaEvents(registry);
  }

  private HeroLinaEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    castIndex = registry.require(BattleCastIndex.class);
    tablesIn = registry.require(BattleStatusInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    effects = registry.require(BattleParticles.class);
    areaRows = registry.require(BattleRegions.class);
    intervals = registry.require(BattleIntervals.class);
    traits = registry.require(BattleAttributes.class);
    unitFilters = registry.require(BattleUnitEvents.class);
    damageIn = registry.require(BattleHitEvents.class);
    registry.require(BattleRegions.class).register("lina", Region::new);
    registry.require(BattleObjectEvents.class).afterSampling.on("lina", 20, this::afterSampling);
    registry.require(BattleCompletion.class).diagnostic.on("lina", 20, this::diagnostic);
    registry.require(BattleLogEvents.class).unitDamage.on("lina", this::unitDamage);
    registry.require(BattleCycle.class).reset.on("lina", 0, this::reset);
    registry.require(BattleTableEvents.class).refresh.on("lina", this::refresh);
    registry.require(BattleTableEvents.class).forget.on("lina", this::forget);
    registry.require(BattleModifierEvents.class).consume.on("lina", 160, this::consume);
    registry.require(BattleModifierEvents.class).carrier.on("lina", this::carrier);
    registry.require(BattleModifierEvents.class).unit.on("lina", this::unit);
    registry.require(BattleHitEvents.class).observed.on("lina", this::observed);
    registry.require(BattleParticleEvents.class).control.on("lina", this::control);
    registry.require(BattleTableEvents.class).endAt.on("lina", this::endAt);
  }

  private static final String DRAGON_SLAVE = "lina_dragon_slave",
      LIGHT_STRIKE = "lina_light_strike_array",
      FLAME_CLOAK = "lina_flame_cloak",
      CLOAK_MOD = "modifier_" + FLAME_CLOAK,
      LAGUNA_FX = "lina_spell_laguna_blade",
      LAGUNA_MOD = "modifier_" + "lina_laguna_blade",
      COUNTERSPELL = "antimage_counterspell";

  // Beam direction comes from CP0 and CP1, never the target name. A block
  // without a beam and delay modifier must not create a forward strike.
  static boolean lagunaPair(int source, int target, int from, int to, boolean reverse) {
    if (!good(from) || !good(to) || from == to) return false;
    return reverse
        ? source == to && target == from
        : source == from && (target == 0 || target == to);
  }

  private String lagunaReflection(int tick, int from, int to) {
    for (Iterator<Cast> it = castIndex.recent.descendingIterator(); it.hasNext(); ) {
      Cast c = it.next();
      if (c.tick() < tick) break;
      if (c.tick() == tick
          && COUNTERSPELL.equals(c.key())
          && (c.flags() & 256) != 0
          && c.source() == from
          && c.target() == to) return COUNTERSPELL;
    }
    return traits.activeEffect(
            BattleProviders.modifierSource("modifier_item_lotus_orb_active"), from)
        ? "item_lotus_orb"
        : null;
  }

  private void lagunaBeams(int tick) {
    for (Iterator<Cast> it = castIndex.recent.descendingIterator(); it.hasNext(); ) {
      Cast c = it.next();
      if (c.tick() < tick) break;
      if (c.tick() != tick
          || !"lina_laguna_blade".equals(c.key())
          || !rules.enabled(c.key())
          || c.slot() < 0) continue;
      for (Particle p : effects.particles.values()) {
        if (p.age != 0 || p.used || !LAGUNA_FX.equals(p.name) || p.caster != p.binding) continue;
        boolean reverse = p.binding != c.source();
        if (!lagunaPair(c.source(), c.target(), p.binding, p.victim, reverse)) continue;
        String reflection = reverse ? lagunaReflection(tick, p.binding, p.victim) : null;
        if (reverse && reflection == null) continue;
        Entity source = input.entity(p.binding), target = input.entity(p.victim);
        Point from = p.origin != null ? p.origin : position(source),
            to = p.end != null ? p.end : position(target);
        if (from == null || to == null) continue;
        for (Modifier m : tablesIn.pendingMods) {
          if (!LAGUNA_MOD.equals(m.name())
              || m.caster() != p.binding
              || m.parent() != p.victim
              || m.duration() <= 0
              || tablesIn.endedMods.contains(m.serial())
              || areaRows.beamAreas.containsKey(m.serial())
              || !reverse && good(c.ability()) && c.ability() != m.ability()) continue;
          Area z =
              areaRows.begin(
                  c,
                  m.parent(),
                  m.serial(),
                  c.time(),
                  m.duration(),
                  from,
                  BattleRules.ENTITY
                      | BattleRules.PARTICLE
                      | BattleRules.SPECIAL
                      | BattleRules.VECTOR);
          z.axisEnd = to;
          z.firstMask = input.mask(source) & input.mask(target);
          if (reverse) z.bindingName = journal.key(reflection);
          areaRows.beamAreas.put(m.serial(), z);
          p.used = true;
          break;
        }
      }
    }
  }

  // Slow Burn can report the original spell as inflictor, even in the
  // impact packet. Consume each actual impact or delay removal only once.
  private record LinaHit(int cast, int victim) {}

  private LinaHit linaHit(Log l, int source, int victim) {
    if ("lina_laguna_blade".equals(l.name())) {
      Area match = null;
      for (Area z : areaRows.beamAreas.values()) {
        if (!"lina_laguna_blade".equals(z.cast.key())
            || !tablesIn.endedMods.contains(z.serial)
            || (z.bindingName >= 0 ? z.cast.target() : z.cast.source()) != source) continue;
        if (good(victim)
            ? z.parent != victim
            : input.slot(z.parent) >= 0
                || !Objects.equals(z.cast.targetName(), l.target())
                || ((z.cast.flags() ^ l.flags()) & 128) != 0) continue;
        if (match != null) return null;
        match = z;
      }
      if (match == null) return null;
      for (int i = journal.hits.size() - 1; i >= 0; i--) {
        Object[] h = journal.hits.get(i);
        if ((int) h[7] != l.tick()) break;
        if ((int) h[13] == match.cast.id() && (int) h[8] == match.parent) return null;
      }
      return new LinaHit(match.cast.id(), match.parent);
    }
    Cast c = castIndex.closest(DRAGON_SLAVE, source, 0, 1200);
    if (c == null || !good(victim)) return null;
    for (Particle p : effects.particles.values()) {
      if (p.age != 0
          || p.used
          || !"lina_spell_dragon_slave_impact".equals(p.name)
          || p.caster != source) continue;
      if (p.owner != victim) {
        // Tempest Double shares a combat-log name with its owner.
        if (!"arc_warden".equals(l.target())) continue;
        boolean clone = false;
        for (Modifier m : tablesIn.modifiers.values())
          if ("modifier_arc_warden_tempest_double".equals(m.name())
              && m.parent() == p.owner
              && m.caster() == victim) {
            clone = true;
            break;
          }
        if (!clone) continue;
      }
      p.used = true;
      return new LinaHit(c.id(), p.owner);
    }
    return null;
  }

  private final class Region extends Area {
    Region(Cast cast, int parent, int serial, int start, int duration, Point center, int flags) {
      super(game.profile, "lina", input.now, cast, parent, serial, start, duration, center, flags);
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
      int end =
          "lina_laguna_blade".equals(cast.key())
              ? statusTime(
                  tick,
                  input.slot(parent),
                  input.slot(bindingName >= 0 ? cast.target() : cast.source()),
                  LAGUNA_MOD,
                  false,
                  input.now)
              : input.now;
      finish(end);
      return true;
    }

    @Override
    boolean expire() throws IOException {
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

  private void afterSampling(int tick) throws IOException {
    lagunaBeams(tick);
  }

  private void diagnostic(Map<String, Object> audit) throws IOException {
    if (game.heroNames().contains("lina")
        && rules.enabled(DRAGON_SLAVE)
        && rules.enabled("lina_laguna_blade")) audit.put("linaEvidence", 1);
  }

  private boolean unitDamage(String k, boolean realActor) {
    return "lina_laguna_blade".equals(k) && realActor && rules.enabled(k);
  }

  private final Map<Integer, Float> targetCreation = new HashMap<>();

  private void reset() {
    targetCreation.clear();
  }

  private boolean refresh(int id, String k, CDOTAModifierBuffTableEntry entry, Modifier old) {
    if (entry != null && ("modifier_lina_flame_cloak".equals(k)) && entry.hasCreationTime()) {
      Float before = targetCreation.put(entry.getSerialNum(), entry.getCreationTime());
      // Refresh of an existing entity can keep its serial. A newer
      // creation time, not a stack packet, restarts the advertised clock.
      if (old != null
          && old.serial() == entry.getSerialNum()
          && old.parent() == entry.getParent()
          && before != null
          && entry.getCreationTime() > before + .01f
          && entry.hasDuration()) {
        Modifier refreshed =
            new Modifier(
                old.serial(),
                old.parent(),
                old.caster(),
                old.ability(),
                old.aura(),
                old.name(),
                entry.getAbilityLevel(),
                millis(entry.getDuration()),
                old.isAura());
        tablesIn.modifiers.put(id, refreshed);
        tablesIn.pendingMods.add(refreshed);
        return true;
      }
    }
    return false;
  }

  private void forget(Modifier old) {
    targetCreation.remove(old.serial());
  }

  private boolean consume(Modifier m, int tick, int j) throws IOException {
    if (!m.isAura()
        && m.duration() > 0
        && input.slot(m.parent()) >= 0
        && input.slot(m.caster()) >= 0
        && (CLOAK_MOD.equals(m.name()) && m.parent() == m.caster()
            || "modifier_stunned".equals(m.name()))) {
      String skill = CLOAK_MOD.equals(m.name()) ? FLAME_CLOAK : LIGHT_STRIKE;
      if (skill.equals(input.spell(input.entity(m.ability()))) && rules.enabled(skill)) {
        timedLink(m, input.slot(m.parent()), input.slot(m.caster()), skill, tick);
        return true;
      }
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
    // The thinker gives a warning even if the terminal particle is absent.
    // Leave radius and radiusAt to the independently measured explosion.
    if (LIGHT_STRIKE.equals(c.key())
        && thinker
        && ("modifier_" + LIGHT_STRIKE).equals(m.name())
        && rules.enabled(c.key())
        && c.tick() == tick
        && c.radius() > 0) z.expected = traits.radius(c);
    areaRows.active.put(m.parent(), z);
  }

  private void observed(Log l) throws IOException {
    int target = l.realTarget() ? input.slot(l.target()) : -1;
    int actor = l.realActor() ? input.slot(l.actor()) : -1;
    if (actor < 0 && target < 0) return;
    // Never attach a damage tick to the most recent cast by
    // proximity alone. Keep the hit at the observed target.
    int victim = target >= 0 ? handle(game.hero(target)) : damageIn.additionalTarget(l, actor);
    int linaCast = -1;
    if (actor >= 0
        && (DRAGON_SLAVE.equals(l.name()) || "lina_laguna_blade".equals(l.name()))
        && rules.enabled(l.name())) {
      LinaHit strike = linaHit(l, handle(game.hero(actor)), victim);
      if (strike != null) {
        linaCast = strike.cast;
        victim = strike.victim;
        target = input.slot(victim);
      } else if (target < 0) return;
    }
    Point p = position(input.entity(victim));
    if (p != null) {
      int id = journal.key(l.name());
      journal.add(
          journal.hits,
          l.time(),
          id,
          actor,
          target,
          l.mask(),
          p.ix(),
          p.iy(),
          l.tick(),
          victim,
          l.amount(),
          l.category(),
          input.slot(l.owner()),
          l.flags(),
          linaCast);
    }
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
        if (LAGUNA_FX.equals(p.name) && cp.hasFallbackPosition()) {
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

  private void timedLink(Modifier m, int j, int actor, String skill, int tick) throws IOException {
    timedLink(m, j, actor, skill, tick, -1);
  }

  private Object[] timedLink(Modifier m, int j, int actor, String skill, int tick, int cast)
      throws IOException {
    int from = statusTime(tick, j, actor, m.name(), true, input.now);
    if (cast >= 0) from = Math.max(from, (int) journal.casts.get(cast)[0]);
    Object[] prior = intervals.heroEffects.get(m.serial());
    if (prior != null) prior[9] = from;
    Object[] row =
        a(
            from,
            j,
            journal.key(m.name()),
            actor,
            m.aura(),
            m.serial(),
            m.parent(),
            m.caster(),
            journal.key(skill),
            -1,
            m.duration(),
            m.ability(),
            input.mask(input.entity(m.parent())));
    if (cast >= 0) {
      row = Arrays.copyOf(row, 14);
      row[13] = cast;
    }
    journal.add(journal.links, row);
    intervals.heroEffects.put(m.serial(), row);
    intervals.register("lina", m);
    return row;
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
