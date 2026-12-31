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

/** Match-local evidence and event handlers for earth_spirit. */
final class HeroEarthSpiritEvents {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattlePositions actors;
  private final BattleCastIndex castIndex;
  private final BattleStatusInput tablesIn;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleParticles effects;
  private final BattleRegions areaRows;
  private final BattleIntervals intervals;
  private final BattleMotionIndex forceIndex;
  private final BattleAttributes traits;
  private final BattleUnitEvents unitFilters;
  private final BattleHitEvents damageIn;

  static void install(BattleRegistry registry) {
    new HeroEarthSpiritEvents(registry);
  }

  private HeroEarthSpiritEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    actors = registry.require(BattlePositions.class);
    castIndex = registry.require(BattleCastIndex.class);
    tablesIn = registry.require(BattleStatusInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    effects = registry.require(BattleParticles.class);
    areaRows = registry.require(BattleRegions.class);
    intervals = registry.require(BattleIntervals.class);
    forceIndex = registry.require(BattleMotionIndex.class);
    traits = registry.require(BattleAttributes.class);
    unitFilters = registry.require(BattleUnitEvents.class);
    damageIn = registry.require(BattleHitEvents.class);
    registry.require(BattleRegions.class).register("earth_spirit", Region::new);
    registry.require(BattleCycle.class).reset.on("earth_spirit", 0, this::reset);
    registry
        .require(BattleObjectEvents.class)
        .beforeSampling
        .on("earth_spirit", 10, this::beforeSampling);
    registry
        .require(BattleCompletion.class)
        .lateStatuses
        .on("earth_spirit", 20, this::lateStatuses);
    registry.require(BattleCompletion.class).unitRows.on("earth_spirit", 40, this::unitRows);
    registry.require(BattleTableEvents.class).refresh.on("earth_spirit", this::refresh);
    registry.require(BattleTableEvents.class).forget.on("earth_spirit", this::forget);
    registry.require(BattleModifierEvents.class).move.on("earth_spirit", this::move);
    registry.require(BattleModifierEvents.class).carrier.on("earth_spirit", this::carrier);
    registry.require(BattleModifierEvents.class).unit.on("earth_spirit", this::unit);
    registry.require(BattleUnitEvents.class).spawn.on("earth_spirit", this::spawn);
    registry.require(BattleControllerEvents.class).ended.on("earth_spirit", this::ended);
    registry.require(BattleHitEvents.class).observed.on("earth_spirit", this::observed);
  }

  private static final String ES_STONE = "earth_spirit_stone_caller",
      ES_SMASH = "earth_spirit_boulder_smash",
      ES_ROLL = "earth_spirit_rolling_boulder",
      ES_GRIP = "earth_spirit_geomagnetic_grip",
      ES_MAG = "earth_spirit_magnetize",
      ES_PETRIFY = "earth_spirit_petrify",
      ES_STONE_UNIT = "npc_dota_earth_spirit_stone";
  private static final String ES_SMASH_MOD = "modifier_" + ES_SMASH,
      ES_ROLL_MOD = "modifier_" + ES_ROLL + "_caster",
      ES_GRIP_MOD = "modifier_" + ES_GRIP,
      ES_GRIP_SILENCE = "modifier_" + ES_GRIP + "_debuff",
      ES_MAG_MOD = "modifier_" + ES_MAG,
      ES_PETRIFY_MOD = "modifier_earthspirit_petrify";
  private final List<Object[]> earthSpiritStates = new ArrayList<>(),
      earthSpiritFlows = new ArrayList<>();
  private final Map<Integer, EsState> esStatesActive = new LinkedHashMap<>();
  private final Map<Integer, EsFlow> esFlowsActive = new LinkedHashMap<>();
  private final Map<Integer, Float> esMagCreation = new HashMap<>();
  private final Map<Integer, Cast> esMagnetizeCast = new HashMap<>();
  private final Map<Integer, Point> esConsumedStones = new HashMap<>();
  private final Set<Integer> esDirectGripHits = new HashSet<>(), esRollHeroHits = new HashSet<>();

  private boolean isEarthSpirit(int j) {
    return j >= 0 && "earth_spirit".equals(game.heroName(j));
  }

  private boolean isEarthSpiritStone(Entity e) {
    return e != null
        && (ES_STONE_UNIT.equals(game.unitName(e)) || ES_STONE_UNIT.equals(input.definition(e)));
  }

  private Cast esFindCast(String skill, int caster, int ability) {
    Cast c = good(ability) ? castIndex.byAbility.get(ability) : null;
    if (c != null
        && skill.equals(c.key())
        && c.source() == caster
        && Math.abs(input.now - c.time()) <= 150) return c;
    return castIndex.closest(skill, caster, ability, 150);
  }

  private boolean esHasMagnetize(int targetHandle, int casterHandle) {
    for (EsState s : esStatesActive.values())
      if (s.kind == 0
          && s.m.parent() == targetHandle
          && s.m.caster() == casterHandle
          && !s.serials.isEmpty()) return true;
    return false;
  }

  private boolean esRollEnhanced(int casterHandle) {
    for (EsFlow f : esFlowsActive.values())
      if (f.kind == 0 && f.handle == casterHandle && f.stoneAt >= 0) return true;
    return false;
  }

  private boolean esInterrupted(int heroHandle) {
    for (Modifier m : tablesIn.pendingMods) {
      if (m.parent() != heroHandle
          || m.caster() == heroHandle
          || tablesIn.endedMods.contains(m.serial())
          || m.isAura()) continue;
      if (BattleRules.control(m.name())
          || m.name().equals("modifier_stunned")
          || m.name().equals("modifier_bashed")
          || m.name().endsWith("_hex")
          || m.name().endsWith("_fear")
          || m.name().equals("modifier_eul_cyclone")) return true;
    }
    return false;
  }

  private final class EsState {
    final Modifier m;
    final int from = input.now, kind, target, actor, targetMask, sourceMask, castId, castTime;
    int flags;
    final Set<Integer> serials = new HashSet<>();
    final List<Integer> samples = new ArrayList<>();

    EsState(Modifier m, int kind, int target, int actor, int flags, int castId, int castTime) {
      this.m = m;
      this.kind = kind;
      this.target = target;
      this.actor = actor;
      this.flags = flags;
      this.castId = castId;
      this.castTime = castTime;
      this.serials.add(m.serial());
      Entity src = input.entity(m.caster());
      sourceMask = input.mask(src);
      targetMask = target >= 0 ? input.mask(input.entity(m.parent())) : sourceMask;
    }

    void sample() throws IOException {
      if (target >= 0) return;
      Entity unit = input.entity(m.parent());
      Point point = position(unit);
      if (point == null) return;
      int x = point.ix(),
          y = point.iy(),
          vis = input.mask(input.entity(m.caster())),
          n = samples.size();
      if (n > 0 && samples.get(n - 3) == x && samples.get(n - 2) == y && samples.get(n - 1) == vis)
        return;
      journal.point();
      samples.add(input.now);
      samples.add(x);
      samples.add(y);
      samples.add(vis);
    }

    void close(int end, boolean expired) throws IOException {
      if (expired && kind == 2 && castId >= 0) {
        for (Particle p : effects.particles.values()) {
          if (p.used
              || !"earthspirit_petrify_shockwave".equals(p.name)
              || p.owner != m.parent()
              || p.caster != m.caster()
              || p.rx < 350
              || p.rx > 1200
              || Math.abs(p.rx - p.ry) >= 1) continue;
          Point atPt = p.origin != null ? p.origin : position(input.entity(m.parent()));
          if (atPt != null) {
            int radius = Math.round(p.rx);
            int vis =
                target >= 0
                    ? input.mask(input.entity(m.parent()))
                    : input.mask(input.entity(m.caster()));
            int at = Math.max(input.now, castTime);
            int proof =
                BattleRules.ENTITY
                    | BattleRules.PARTICLE
                    | BattleRules.SPECIAL
                    | BattleRules.SIZE
                    | BattleRules.INSTANT;
            journal.add(
                journal.regions,
                at,
                at,
                castId,
                m.parent(),
                atPt.x(),
                atPt.y(),
                radius,
                0,
                vis,
                proof,
                at,
                List.of(),
                List.of(),
                0,
                at,
                0,
                0,
                0,
                at,
                -1,
                p.rx,
                450 + traits.areaBonus(m.caster()),
                input.now,
                input.now,
                -1);
          }
          p.used = true;
          break;
        }
      }
      trimAfter(samples, 4, end - 1);
      if (end > from && (target >= 0 || !samples.isEmpty()))
        journal.add(
            earthSpiritStates,
            from,
            end,
            kind,
            target,
            actor,
            m.parent(),
            m.serial(),
            m.duration(),
            targetMask,
            sourceMask,
            flags,
            samples);
    }
  }

  private final class EsFlow {
    final Modifier m;
    final int castId, kind, actor, handle, from, startMask;
    int x0, y0, x1, y1, stoneAt = -1;
    final List<Integer> track = new ArrayList<>();

    EsFlow(Modifier m, Cast c, int kind, int actor, int handle, Point refPoint) {
      this.m = m;
      this.castId = c.id();
      this.kind = kind;
      this.actor = actor;
      this.handle = handle;
      this.from = Math.max(input.now, c.time());
      this.startMask = input.mask(input.entity(m.caster()));
      this.x0 = x(refPoint);
      this.y0 = y(refPoint);
      if (kind != 0) this.stoneAt = 0;
    }

    void append(int time, Point point, int vis) throws IOException {
      if (point == null) return;
      int px = point.ix(), py = point.iy(), n = track.size();
      if (n >= 4) {
        int lt = track.get(n - 4);
        if (time < lt) return;
        if (time == lt) {
          track.set(n - 3, px);
          track.set(n - 2, py);
          track.set(n - 1, vis);
          return;
        }
        if (track.get(n - 3) == px && track.get(n - 2) == py && track.get(n - 1) == vis) return;
      }
      journal.point();
      track.add(time);
      track.add(px);
      track.add(py);
      track.add(vis);
    }

    void sample() throws IOException {
      Entity unit = input.entity(handle);
      Point point = position(unit);
      int vis = kind == 0 ? input.mask(unit) : input.mask(input.entity(m.caster()));
      append(Math.max(input.now, from), point, vis);
    }

    void close(int end, int outcome) throws IOException {
      if (end <= from) return;
      trimAfter(track, 4, end);
      Entity unit = input.entity(handle);
      Point finalPt = position(unit);
      if (finalPt != null && (kind != 0 || integer(n(unit, "m_iHealth"), 0) > 0)) {
        int vis = kind == 0 ? input.mask(unit) : input.mask(input.entity(m.caster()));
        append(end, finalPt, vis);
      }
      if (track.isEmpty()) return;
      int n = track.size();
      int fx = track.get(0 + 1),
          fy = track.get(0 + 2),
          lx = track.get(n - 3),
          ly = track.get(n - 2);
      int prepEnd = kind == 0 ? Math.min(end, from + 600) : 0;
      int sAt = kind == 0 ? (stoneAt >= 0 ? Math.max(from, Math.min(end, stoneAt)) : -1) : 0;
      int ax0 = x0, ay0 = y0, ax1 = x1, ay1 = y1;
      if (kind != 0) {
        if (ax0 <= 0 || ay0 <= 0) {
          ax0 = fx;
          ay0 = fy;
        }
        ax1 = lx;
        ay1 = ly;
        if (Math.hypot(ax1 - ax0, ay1 - ay0) < 1) return;
      } else if (sAt < 0) {
        ax1 = 0;
        ay1 = 0;
      }
      journal.add(
          earthSpiritFlows,
          from,
          end,
          castId,
          kind,
          actor,
          handle,
          prepEnd,
          sAt,
          outcome,
          startMask,
          ax0,
          ay0,
          ax1,
          ay1,
          track);
    }
  }

  private void esCheckRollStone() {
    for (Particle p : effects.particles.values()) {
      if (p.used || !"espirit_rollingboulder_stone".equals(p.name)) continue;
      for (EsFlow f : esFlowsActive.values()) {
        if (f.kind != 0 || f.stoneAt >= 0 || f.handle != p.caster) continue;
        f.stoneAt = Math.max(f.from, input.now);
        Point sp = esConsumedStones.get(f.handle);
        if (sp == null) {
          Point heroPt = position(input.entity(f.handle));
          double best = Double.MAX_VALUE;
          for (Area z : areaRows.active.values()) {
            if (!ES_STONE.equals(z.cast.key()) || z.cast.source() != f.handle) continue;
            Entity se = input.entity(z.parent);
            if (!tablesIn.deleted.contains(z.parent)
                && integer(n(se, "m_iHealth"), 1) > 0
                && integer(n(se, "m_lifeState"), 0) == 0) continue;
            Point cand = position(se);
            if (cand == null) cand = z.center;
            if (cand == null) continue;
            double d = heroPt == null ? 0 : heroPt.distance(cand);
            if (d < best) {
              best = d;
              sp = cand;
            }
          }
        }
        if (sp == null) sp = position(input.entity(f.handle));
        f.x1 = x(sp);
        f.y1 = y(sp);
        p.used = true;
        break;
      }
    }
  }

  private void updateEarthSpirit(int tick) throws IOException {
    for (Iterator<Cast> it = castIndex.recent.descendingIterator(); it.hasNext(); ) {
      Cast c = it.next();
      if (c.tick() < tick) break;
      if (c.tick() == tick
          && ES_MAG.equals(c.key())
          && isEarthSpirit(c.slot())
          && rules.enabled(ES_MAG)) esMagnetizeCast.put(c.source(), c);
    }
    esCheckRollStone();
    Set<Integer> rollStunCasters = new HashSet<>();
    for (Modifier m : tablesIn.pendingMods) {
      if ("modifier_stunned".equals(m.name())
          && !tablesIn.endedMods.contains(m.serial())
          && !m.isAura()
          && input.slot(m.parent()) >= 0
          && isEarthSpirit(input.slot(m.caster()))
          && ES_ROLL.equals(input.spell(input.entity(m.ability()))))
        rollStunCasters.add(m.caster());
    }
    Set<Integer> enhancedRollCasters = new HashSet<>();
    for (var it = esFlowsActive.values().iterator(); it.hasNext(); ) {
      EsFlow f = it.next();
      boolean unitDead =
          endedUnit(f.handle)
              || (f.kind != 0 && integer(n(input.entity(f.handle), "m_lifeState"), 0) != 0);
      if (tablesIn.endedMods.contains(f.m.serial()) || unitDead) {
        if (f.kind == 0 && f.stoneAt >= 0) enhancedRollCasters.add(f.handle);
        int outcome;
        if (f.kind == 0) {
          boolean hit = rollStunCasters.contains(f.handle) || esRollHeroHits.contains(f.handle);
          if (hit) outcome = 1;
          else if (input.now - f.from < 580) outcome = 2;
          else if (unitDead || esInterrupted(f.handle)) outcome = 3;
          else outcome = 0;
        } else {
          outcome = unitDead ? 1 : 0;
        }
        f.close(input.now, outcome);
        it.remove();
      } else f.sample();
    }
    for (var it = esStatesActive.values().iterator(); it.hasNext(); ) {
      EsState state = it.next();
      state.serials.removeAll(tablesIn.endedMods);
      boolean dead =
          endedUnit(state.m.parent())
              || (state.target < 0
                  && integer(n(input.entity(state.m.parent()), "m_lifeState"), 0) != 0);
      if (state.serials.isEmpty() || dead) {
        state.close(input.now, state.serials.isEmpty());
        it.remove();
      } else state.sample();
    }
    for (Modifier m : tablesIn.pendingMods) {
      if (tablesIn.endedMods.contains(m.serial()) || m.isAura()) continue;
      int actor = input.slot(m.caster());
      if (!isEarthSpirit(actor)) continue;
      String button = input.spell(input.entity(m.ability()));
      if (ES_ROLL_MOD.equals(m.name())
          && ES_ROLL.equals(button)
          && m.parent() == m.caster()
          && rules.enabled(ES_ROLL)
          && !endedUnit(m.parent())) {
        Cast c = esFindCast(ES_ROLL, m.caster(), m.ability());
        if (c == null) continue;
        Point aim = c.click();
        for (Particle p : effects.particles.values()) {
          if (p.used
              || !"espirit_rollingboulder".equals(p.name)
              || (p.owner != m.parent() && p.caster != m.parent())
              || Math.abs(input.now - p.created) > 70) continue;
          if (p.end != null) aim = p.end;
          p.used = true;
          break;
        }
        EsFlow flow = new EsFlow(m, c, 0, actor, m.parent(), aim);
        EsFlow prior = esFlowsActive.put(m.serial(), flow);
        if (prior != null) prior.close(input.now, 0);
        flow.sample();
        continue;
      }
      if ((ES_SMASH_MOD.equals(m.name()) && ES_SMASH.equals(button) && rules.enabled(ES_SMASH)
              || ES_GRIP_MOD.equals(m.name()) && ES_GRIP.equals(button) && rules.enabled(ES_GRIP))
          && input.slot(m.parent()) < 0
          && isEarthSpiritStone(input.entity(m.parent()))) {
        int kind = ES_SMASH_MOD.equals(m.name()) ? 1 : 2;
        Cast c = esFindCast(kind == 1 ? ES_SMASH : ES_GRIP, m.caster(), m.ability());
        if (c == null) continue;
        for (var it = esFlowsActive.values().iterator(); it.hasNext(); ) {
          EsFlow prev = it.next();
          if (prev.kind != 0 && prev.handle == m.parent()) {
            prev.close(input.now, 0);
            it.remove();
          }
        }
        EsFlow flow = new EsFlow(m, c, kind, actor, m.parent(), position(input.entity(m.parent())));
        EsFlow prior = esFlowsActive.put(m.serial(), flow);
        if (prior != null) prior.close(input.now, 0);
        flow.sample();
        continue;
      }
      if (ES_MAG_MOD.equals(m.name()) && ES_MAG.equals(button) && rules.enabled(ES_MAG)) {
        int target = input.slot(m.parent());
        if (target < 0 || endedUnit(m.parent())) continue;
        boolean self = target == actor;
        if (!self && Objects.equals(game.team(actor), game.team(target))) continue;
        EsState state = new EsState(m, 0, target, actor, self ? 2 : 0, -1, 0);
        EsState prior = esStatesActive.put(m.serial(), state);
        if (prior != null) prior.close(input.now, false);
        continue;
      }
      if (ES_GRIP_SILENCE.equals(m.name()) && ES_GRIP.equals(button) && rules.enabled(ES_GRIP)) {
        int target = input.slot(m.parent());
        if (target < 0
            || endedUnit(m.parent())
            || Objects.equals(game.team(actor), game.team(target))) continue;
        boolean direct = esDirectGripHits.contains(m.parent());
        int flags = !direct && esHasMagnetize(m.parent(), m.caster()) ? 1 : 0;
        EsState merged = null;
        for (EsState existing : esStatesActive.values()) {
          if (existing.kind == 1
              && existing.target == target
              && existing.actor == actor
              && existing.from == input.now
              && existing.m.duration() == m.duration()) {
            merged = existing;
            break;
          }
        }
        if (merged != null) {
          merged.serials.add(m.serial());
          if (direct) merged.flags &= ~1;
          continue;
        }
        EsState state = new EsState(m, 1, target, actor, flags, -1, 0);
        EsState prior = esStatesActive.put(m.serial(), state);
        if (prior != null) prior.close(input.now, false);
        continue;
      }
      if (ES_PETRIFY_MOD.equals(m.name())
          && ES_PETRIFY.equals(button)
          && rules.enabled(ES_PETRIFY)) {
        if (endedUnit(m.parent())) continue;
        int target = input.slot(m.parent()), flags;
        if (target >= 0)
          flags =
              target == actor ? 1 : (Objects.equals(game.team(actor), game.team(target)) ? 2 : 0);
        else if (isEarthSpiritStone(input.entity(m.parent()))) flags = 4;
        else continue;
        Cast c = esFindCast(ES_PETRIFY, m.caster(), m.ability());
        EsState state =
            new EsState(
                m, 2, target, actor, flags, c != null ? c.id() : -1, c != null ? c.time() : 0);
        EsState prior = esStatesActive.put(m.serial(), state);
        if (prior != null) prior.close(input.now, false);
        state.sample();
        continue;
      }
      if ("modifier_stunned".equals(m.name()) && ES_ROLL.equals(button) && rules.enabled(ES_ROLL)) {
        int target = input.slot(m.parent());
        if (target < 0
            || endedUnit(m.parent())
            || Objects.equals(game.team(actor), game.team(target))) continue;
        int flags =
            (enhancedRollCasters.contains(m.caster()) || esRollEnhanced(m.caster())) ? 1 : 0;
        EsState state = new EsState(m, 3, target, actor, flags, -1, 0);
        EsState prior = esStatesActive.put(m.serial(), state);
        if (prior != null) prior.close(input.now, false);
      }
    }
    esCheckRollStone();
    Set<String> seenMagSpread = new HashSet<>();
    for (Particle p : effects.particles.values()) {
      if (p.used || !"espirit_stone_explosion".equals(p.name) || p.origin == null) continue;
      int actor = input.slot(p.caster);
      if (!isEarthSpirit(actor) || !rules.enabled(ES_MAG)) continue;
      if (p.rx < 300 || p.rx > 1200 || Math.abs(p.rx - p.ry) >= 1 || Math.abs(p.rx - p.rz) >= 1)
        continue;
      int radius = Math.round(p.rx);
      if (radius < 520) {
        Cast c = esFindCast(ES_MAG, p.caster, 0);
        if (c == null) continue;
        esMagnetizeCast.put(c.source(), c);
        int at = Math.max(input.now, c.time()), vis = input.mask(input.entity(c.source()));
        int proof =
            BattleRules.PARTICLE | BattleRules.SPECIAL | BattleRules.SIZE | BattleRules.INSTANT;
        journal.add(
            journal.regions,
            at,
            at,
            c.id(),
            c.source(),
            p.origin.x(),
            p.origin.y(),
            radius,
            0,
            vis,
            proof,
            at,
            List.of(),
            List.of(),
            0,
            at,
            0,
            0,
            0,
            at,
            -1,
            p.rx,
            350 + traits.areaBonus(c),
            input.now,
            input.now,
            -1);
        p.used = true;
      } else {
        Cast c = esMagnetizeCast.get(p.caster);
        if (c == null || input.now < c.time()) continue;
        String dedup = p.caster + ":" + p.origin.ix() + ":" + p.origin.iy() + ":" + radius;
        if (!seenMagSpread.add(dedup)) {
          p.used = true;
          continue;
        }
        int stoneHandle = 0;
        double bestDist = 96;
        Particle matchedXpld = null;
        for (Particle q : effects.particles.values()) {
          if (q.used
              || !"espirit_stoneismagnetized_xpld".equals(q.name)
              || q.caster != p.caster
              || !good(q.owner)) continue;
          Point qp = q.origin != null ? q.origin : position(input.entity(q.owner));
          if (qp == null) continue;
          double d = qp.distance(p.origin);
          if (d < bestDist) {
            bestDist = d;
            stoneHandle = q.owner;
            matchedXpld = q;
          }
        }
        if (matchedXpld != null) matchedXpld.used = true;
        int vis = input.mask(input.entity(c.source()));
        int proof =
            BattleRules.PARTICLE
                | BattleRules.SPECIAL
                | BattleRules.SIZE
                | BattleRules.INSTANT
                | BattleRules.SECONDARY;
        journal.add(
            journal.regions,
            input.now,
            input.now,
            c.id(),
            stoneHandle,
            p.origin.x(),
            p.origin.y(),
            radius,
            0,
            vis,
            proof,
            input.now,
            List.of(),
            List.of(),
            0,
            input.now,
            0,
            0,
            0,
            input.now,
            -1,
            p.rx,
            600 + traits.areaBonus(c),
            input.now,
            input.now,
            -1);
        p.used = true;
      }
    }
    esConsumedStones.clear();
    esDirectGripHits.clear();
    esRollHeroHits.clear();
  }

  private final class Region extends Area {
    Region(Cast cast, int parent, int serial, int start, int duration, Point center, int flags) {
      super(
          game.profile,
          "earth_spirit",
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
      if ((serial != 0 && tablesIn.endedMods.contains(serial))
          || tablesIn.deleted.contains(parent)
          || serial == 0 && integer(n(input.entity(parent), "m_iHealth"), 1) == 0
          || (serial == 0
              && ES_STONE.equals(cast.key())
              && integer(n(input.entity(parent), "m_lifeState"), 0) != 0)) {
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
    esStatesActive.clear();
    esFlowsActive.clear();
    esMagCreation.clear();
    esMagnetizeCast.clear();
    esConsumedStones.clear();
    esDirectGripHits.clear();
    esRollHeroHits.clear();
  }

  private void beforeSampling(int tick) throws IOException {
    updateEarthSpirit(tick);
  }

  private void lateStatuses(Map<String, Object> out) throws IOException {
    for (EsState state : esStatesActive.values()) state.close(input.now + 1, false);
    for (EsFlow flow : esFlowsActive.values()) flow.close(input.now + 1, 4);
  }

  private void unitRows(Map<String, Object> out) throws IOException {
    if (game.heroNames().contains("earth_spirit")
        && (rules.enabled(ES_STONE)
            || rules.enabled(ES_SMASH)
            || rules.enabled(ES_ROLL)
            || rules.enabled(ES_GRIP)
            || rules.enabled(ES_MAG)
            || rules.enabled(ES_PETRIFY))) {
      out.put("earthSpiritStates", earthSpiritStates);
      out.put("earthSpiritFlows", earthSpiritFlows);
    }
  }

  private boolean refresh(int id, String k, CDOTAModifierBuffTableEntry entry, Modifier old) {
    if (entry != null && ES_MAG_MOD.equals(k) && entry.hasCreationTime()) {
      Float before = esMagCreation.put(entry.getSerialNum(), entry.getCreationTime());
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
    esMagCreation.remove(old.serial());
  }

  private void move(Modifier m, int tick, int j, Cast c) throws IOException {
    if (c.source() != m.caster() || m.isAura() || !rules.enabled(c.key())) return;
    boolean esSmash =
        ES_SMASH.equals(c.key())
            && ES_SMASH_MOD.equals(m.name())
            && isEarthSpirit(c.slot())
            && ES_SMASH.equals(input.spell(input.entity(m.ability())))
            && Math.abs(input.now - c.time()) <= 150;
    boolean esGrip =
        ES_GRIP.equals(c.key())
            && ES_GRIP_MOD.equals(m.name())
            && isEarthSpirit(c.slot())
            && ES_GRIP.equals(input.spell(input.entity(m.ability())))
            && Math.abs(input.now - c.time()) <= 150;
    Point startPos = actors.previous[j] == null ? position(game.hero(j)) : actors.previous[j];
    if ((esSmash || esGrip) && startPos != null) {
      Point origin = startPos, requested = null;
      forceIndex.forced.put(
          m.serial(),
          new Motion(
              c, j, Math.max(input.now, c.time()), origin, input.mask(game.hero(j)), requested));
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
      if (ES_STONE.equals(c.key())
          && (integer(n(parent, "m_iHealth"), 1) == 0
              || integer(n(parent, "m_lifeState"), 0) != 0)) {
        Point sp = position(parent);
        if (sp != null) esConsumedStones.put(m.caster(), sp);
        return;
      }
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

  private void spawn(String ability, int handle, Entity e, int tick, String specific, String unit)
      throws IOException {
    Entity owner = game.reference(e, "m_hOwnerEntity");
    if (owner == null) return;
    if (ES_STONE.equals(ability)
        && (integer(n(e, "m_iHealth"), 1) == 0 || integer(n(e, "m_lifeState"), 0) != 0)) {
      Point sp = position(e);
      if (sp != null) esConsumedStones.put(owner.getHandle(), sp);
      return;
    }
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

  private boolean ended(int serial, Motion m, int tick) throws IOException {
    boolean ended = tablesIn.endedMods.contains(serial);
    int end = input.now;
    if (!ended && input.now - m.start() < 6000) return false;
    Entity hero = game.hero(m.target());
    Point p = position(hero);
    if ((ES_SMASH.equals(m.cast().key()) || ES_GRIP.equals(m.cast().key()))
        && actors.previous[m.target()] != null
        && p != null
        && p.distance(actors.previous[m.target()]) > 200) p = actors.previous[m.target()];
    if (p == null || m.from().distance(p) < 1 || !tablesIn.endedMods.contains(serial)) return true;
    if ((ES_SMASH.equals(m.cast().key()) || ES_GRIP.equals(m.cast().key()))
        && input.now <= m.start()) return true;
    journal.add(
        journal.moves,
        m.start(),
        input.now,
        m.cast().id(),
        m.target(),
        x(m.from()),
        y(m.from()),
        x(p),
        y(p),
        m.visibility() & input.mask(hero));
    return true;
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
      if (l.type().equals("damage")
          && actor >= 0
          && target >= 0
          && good(victim)
          && isEarthSpirit(actor)) {
        if (ES_GRIP.equals(l.name())) esDirectGripHits.add(victim);
        else if (ES_ROLL.equals(l.name())) esRollHeroHits.add(handle(game.hero(actor)));
      }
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
    }
  }

  private boolean endedUnit(int h) {
    return tablesIn.deleted.contains(h) || integer(n(input.entity(h), "m_iHealth"), 0) <= 0;
  }
}
