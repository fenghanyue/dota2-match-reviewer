package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleFlightIndex.Tracking;
import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;

/** Match-local evidence and event handlers for dragon_knight. */
final class HeroDragonKnightEvents {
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
  private final BattleFlightIndex travel;
  private final BattleAttributes traits;
  private final BattleHitEvents damageIn;

  static void install(BattleRegistry registry) {
    new HeroDragonKnightEvents(registry);
  }

  private HeroDragonKnightEvents(BattleRegistry registry) {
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
    travel = registry.require(BattleFlightIndex.class);
    traits = registry.require(BattleAttributes.class);
    damageIn = registry.require(BattleHitEvents.class);
    registry.require(BattleAttributes.class).casterBonus.on("dragon_knight", this::casterBonus);
    registry.require(BattleRegions.class).register("dragon_knight", Region::new);
    registry.require(BattleCycle.class).beforeLogs.on("dragon_knight", 30, this::beforeLogs);
    registry
        .require(BattleObjectEvents.class)
        .beforeModifiers
        .on("dragon_knight", 20, this::beforeModifiers);
    registry.require(BattleModifierEvents.class).consume.on("dragon_knight", 90, this::consume);
    registry.require(BattleHitEvents.class).observed.on("dragon_knight", this::observed);
    registry.require(BattleTableEvents.class).endAt.on("dragon_knight", this::endAt);
  }

  private static final String DK_FIREBALL = "dragon_knight_fireball",
      DK_TAIL = "dragon_knight_dragon_tail",
      DK_FORM = "dragon_knight_elder_dragon_form",
      DK_DRAGON = "modifier_dragon_knight_dragon_form";
  private int dkSlot = -1;

  private boolean dragonModifier(Modifier m, int tick) throws IOException {
    if (dkSlot < 0 || m.isAura() || m.caster() != handle(game.hero(dkSlot))) return false;
    String skill = input.spell(input.entity(m.ability()));
    if (DK_FORM.equals(skill)
        && m.parent() == m.caster()
        && DK_DRAGON.equals(m.name())
        && rules.enabled(DK_FORM)) {
      timedLink(m, dkSlot, dkSlot, DK_FORM, tick);
      return true;
    }
    if (!DK_TAIL.equals(skill) || !"modifier_stunned".equals(m.name()) || !rules.enabled(DK_TAIL))
      return false;
    int victim = input.slot(m.parent());
    if (victim >= 0) timedLink(m, victim, dkSlot, DK_TAIL, tick);
    Cast c = castIndex.byAbility.get(m.ability());
    Point point = position(input.entity(m.parent()));
    if (point != null
        && c != null
        && DK_TAIL.equals(c.key())
        && c.source() == m.caster()
        && c.target() == m.parent()
        && c.time() <= input.now
        && input.now - c.time() <= 2500
        && markers.flashes.add(c.id())) {
      int at = statusTime(tick, victim, dkSlot, m.name(), true, input.now),
          radius = 50 + traits.areaBonus(c);
      at = Math.max(at, c.time());
      journal.add(
          journal.regions,
          at,
          at,
          c.id(),
          m.parent(),
          point.x(),
          point.y(),
          radius,
          0,
          input.mask(input.entity(m.parent())) & input.mask(input.entity(m.caster())),
          BattleRules.INSTANT | BattleRules.ENTITY | BattleRules.SPECIAL | BattleRules.SIZE,
          at,
          List.of(),
          List.of(),
          0,
          at,
          m.serial(),
          0,
          0,
          at,
          -1,
          0,
          radius,
          input.now,
          input.now,
          -1);
    }
    return victim >= 0;
  }

  private void dragonFireballs(int tick) throws IOException {
    if (dkSlot < 0 || !rules.enabled(DK_FIREBALL)) return;
    final int h = handle(game.hero(dkSlot));
    Modifier born = null;
    Cast c = null;
    for (Modifier m : tablesIn.pendingMods) {
      if (!("modifier_" + DK_FIREBALL).equals(m.name())
          || m.duration() <= 0
          || !good(m.parent())
          || tablesIn.endedMods.contains(m.serial())) continue;
      Cast candidate = castIndex.byAbility.get(m.ability());
      if (candidate == null
          || !DK_FIREBALL.equals(candidate.key())
          || candidate.source() != m.caster()
          || Math.abs(candidate.time() - input.now) > 100
          || (candidate.flags() & 4) == 0) continue;
      // A copy or stolen cast in the same packet makes an unbound
      // ground particle ambiguous. Do not assign it by proximity.
      if (born != null) return;
      born = m;
      c = candidate;
    }
    if (born == null || c.source() != h || areaRows.active.containsKey(born.parent())) return;
    Particle ground = null;
    boolean castMarker = false;
    int particle = -1;
    for (var e : effects.particles.entrySet()) {
      Particle p = e.getValue();
      if (p.age != 0 || p.origin == null) continue;
      if ("dragon_knight_shard_fireball_cast".equals(p.name) && p.caster == h && p.binding == h)
        castMarker = true;
      if (!"dragon_knight_shard_fireball".equals(p.name)
          || p.used
          || p.end == null
          || !p.origin.near(p.end)
          || effects.endedParticles.contains(e.getKey())) continue;
      if (ground != null) return;
      ground = p;
      particle = e.getKey();
    }
    if (!castMarker || ground == null) return;
    int at = Math.max(c.time(), input.now), radius = traits.radius(c);
    if (radius < 275 || radius > 900) return;
    Area zone =
        areaRows.begin(
            c,
            born.parent(),
            born.serial(),
            at,
            born.duration(),
            ground.origin,
            BattleRules.ENTITY | BattleRules.PARTICLE | BattleRules.SIZE | BattleRules.SPECIAL);
    zone.radius = zone.expected = radius;
    if (zone instanceof Region fire) fire.threadParticle = particle;
    areaRows.active.put(born.parent(), zone);
    ground.used = true;
  }

  private int casterBonus(Entity unit, int source) {
    int bonus = 0;
    if ("dragon_knight".equals(game.unitName(unit))) {
      Entity passive = input.findButton(unit, "dragon_knight_wyrms_wrath");
      int level = passive == null ? 0 : integer(n(passive, "m_iLevel"), 0);
      if (level > 0 && level <= 4) {
        int increase = 20 + level * 20;
        if (castIndex
            .talents
            .getOrDefault(source, Set.of())
            .contains("special_bonus_unique_dragon_knight_wyrms_wrath_damage"))
          increase += increase / 2;
        bonus += increase;
      }
    }
    return bonus;
  }

  private final class Region extends Area {
    private int threadParticle = -1;

    Region(Cast cast, int parent, int serial, int start, int duration, Point center, int flags) {
      super(
          game.profile,
          "dragon_knight",
          input.now,
          cast,
          parent,
          serial,
          start,
          duration,
          center,
          flags);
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
      if (DK_FIREBALL.equals(cast.key())
              && (evidence & BattleRules.SPECIAL) != 0
              && input.now >= from + normal
          || (serial != 0 && tablesIn.endedMods.contains(serial))
          || tablesIn.deleted.contains(parent)
          || (threadParticle >= 0 && effects.endedParticles.contains(threadParticle))
          || serial == 0 && integer(n(input.entity(parent), "m_iHealth"), 1) == 0) {
        finish(DK_FIREBALL.equals(cast.key()) ? Math.min(input.now, from + normal) : input.now);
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

  private void beforeLogs(int t) throws IOException {
    if (t == game.startTick()) dkSlot = input.slot("dragon_knight");
  }

  private void beforeModifiers(int tick) throws IOException {
    if (dkSlot >= 0) dragonFireballs(tick);
  }

  private boolean consume(Modifier m, int tick, int j) throws IOException {
    return dragonModifier(m, tick);
  }

  private void observed(Log l) throws IOException {
    int target = l.realTarget() ? input.slot(l.target()) : -1;
    int actor = l.realActor() ? input.slot(l.actor()) : -1;
    if (actor < 0 && target < 0) return;
    // Never attach a damage tick to the most recent cast by
    // proximity alone. Keep the hit at the observed target.
    int victim = target >= 0 ? handle(game.hero(target)) : damageIn.additionalTarget(l, actor);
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
          -1);
      if (BattleRules.direct(l.name())) {
        Tracking candidate = null;
        for (Tracking tr : travel.tracking.values()) {
          if (tr.name != id
              || tr.actor != actor
              || tr.launch.target() != victim
              || tr.pos.distance(p) > Math.max(275, tr.launch.speed() * .18)) continue;
          if (candidate != null) {
            candidate = null;
            break;
          }
          candidate = tr;
        }
        if (candidate != null) {
          candidate.impact = l.time();
          journal.hits.get(journal.hits.size() - 1)[13] = candidate.castId;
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
    intervals.register("dragon_knight", m);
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
