package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleFlightIndex.Tracking;
import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;
import skadistats.clarity.wire.shared.demo.proto.DemoUserMessages.CUserMsg_ParticleManager;

/** Match-local evidence and event handlers for tidehunter. */
final class HeroTidehunterEvents {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattleCastIndex castIndex;
  private final BattleStatusInput tablesIn;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleParticles effects;
  private final BattleIntervals intervals;
  private final BattleFlightIndex travel;
  private final BattleAttributes traits;
  private final BattleHitEvents damageIn;

  static void install(BattleRegistry registry) {
    new HeroTidehunterEvents(registry);
  }

  private HeroTidehunterEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    castIndex = registry.require(BattleCastIndex.class);
    tablesIn = registry.require(BattleStatusInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    effects = registry.require(BattleParticles.class);
    intervals = registry.require(BattleIntervals.class);
    travel = registry.require(BattleFlightIndex.class);
    traits = registry.require(BattleAttributes.class);
    damageIn = registry.require(BattleHitEvents.class);
    registry.require(BattleCycle.class).reset.on("tidehunter", 0, this::reset);
    registry.require(BattleCycle.class).retire.on("tidehunter", this::retire);
    registry.require(BattleCycle.class).beforePositions.on("tidehunter", 20, this::beforePositions);
    registry
        .require(BattleObjectEvents.class)
        .beforeStates
        .on("tidehunter", 140, this::beforeStates);
    registry.require(BattleCompletion.class).lateStatuses.on("tidehunter", 50, this::lateStatuses);
    registry.require(BattleCompletion.class).lastRows.on("tidehunter", 30, this::lastRows);
    registry
        .require(BattleCompletion.class)
        .beforeConnections
        .on("tidehunter", 80, this::beforeConnections);
    registry.require(BattleCompletion.class).diagnostic.on("tidehunter", 50, this::diagnostic);
    registry
        .require(BattleLogEvents.class)
        .combat
        .on("tidehunter", 0, this::combat, "modifier_remove");
    registry.require(BattleModifierEvents.class).consume.on("tidehunter", 420, this::consume);
    registry.require(BattleHitEvents.class).observed.on("tidehunter", this::observed);
    registry.require(BattleLinearEvents.class).open.on("tidehunter", this::open);
    registry.require(BattleLinearEvents.class).stop.on("tidehunter", this::stop);
    registry.require(BattleLinearEvents.class).clip.on("tidehunter", this::clip);
    registry.require(BattleParticleEvents.class).control.on("tidehunter", this::control);
  }

  private static final String TIDE_GUSH = "tidehunter_gush",
      TIDE_KRAKEN = "tidehunter_kraken_shell",
      TIDE_ANCHOR = "tidehunter_anchor_smash",
      TIDE_RAVAGE = "tidehunter_ravage",
      TIDE_DEAD = "tidehunter_dead_in_the_water";
  private static final String TIDE_KRAKEN_BOOST = "modifier_" + TIDE_KRAKEN + "_boost",
      TIDE_RAVAGE_MOD = "modifier_" + TIDE_RAVAGE,
      TIDE_DEAD_MOD = "modifier_" + TIDE_DEAD,
      TIDE_ANCHOR_UNIT_MOD = "modifier_tidehunter_anchor_unit",
      TIDE_AUTO_SMASH_TALENT = "special_bonus_unique_tidehunter_smash_on_blubber";

  private record TideMark(Modifier mod, Object[] row) {}

  private record AnchorUnit(int handle, int caster, int ability, int serial, int tick) {}

  private final class TideAnchor {
    final Modifier debuff;
    final AnchorUnit unit;
    final int castId, actor, target, from, normal, anchorMask, targetMask, initX, initY;
    final List<Integer> track = new ArrayList<>();
    int lastX, lastY, lastMask, lastHp;

    TideAnchor(
        Modifier debuff,
        AnchorUnit unit,
        int castId,
        int actor,
        int target,
        Point p,
        int aMask,
        int tMask,
        int hp) {
      this.debuff = debuff;
      this.unit = unit;
      this.castId = castId;
      this.actor = actor;
      this.target = target;
      this.from = input.now;
      this.normal = Math.max(0, debuff.duration());
      this.anchorMask = lastMask = aMask;
      this.targetMask = tMask;
      this.initX = lastX = p.ix();
      this.initY = lastY = p.iy();
      this.lastHp = Math.max(1, Math.min(16, hp));
      track.add(from);
      track.add(initX);
      track.add(initY);
      track.add(anchorMask);
      track.add(lastHp);
    }

    void sample(Entity e) throws IOException {
      Point p = position(e);
      if (p == null) return;
      int vis = input.mask(e), hp = Math.max(1, Math.min(16, integer(n(e, "m_iHealth"), lastHp)));
      int px = p.ix(), py = p.iy();
      if (px == lastX && py == lastY && vis == lastMask && hp == lastHp) return;
      journal.point();
      if (!track.isEmpty() && track.get(track.size() - 5) == input.now)
        track.subList(track.size() - 5, track.size()).clear();
      track.add(input.now);
      track.add(px);
      track.add(py);
      track.add(vis);
      track.add(hp);
      lastX = px;
      lastY = py;
      lastMask = vis;
      lastHp = hp;
    }

    void finish(int end) throws IOException {
      if (end <= from) return;
      trimAfter(track, 5, end - 1);
      if (track.isEmpty()) return;
      journal.add(
          tideAnchors,
          from,
          end,
          castId,
          actor,
          target,
          unit.handle,
          initX,
          initY,
          normal,
          anchorMask,
          targetMask,
          track);
    }
  }

  private final Map<Integer, TideMark> tideMarks = new LinkedHashMap<>();
  private final Map<Integer, AnchorUnit> tideAnchorUnits = new LinkedHashMap<>();
  private final Map<Integer, TideAnchor> liveTideAnchors = new LinkedHashMap<>();
  private final List<Object[]> tideAnchors = new ArrayList<>();
  private final Set<Integer> tideRavageDone = new HashSet<>(), tideAnchorDone = new HashSet<>();
  private final Map<Integer, Integer> tideKrakenPurgeLogs = new HashMap<>();

  private boolean tidehunterModifier(Modifier m, int target) throws IOException {
    if (m.isAura() || target < 0 || endedUnit(m.parent())) return false;
    boolean boost = TIDE_KRAKEN_BOOST.equals(m.name()), ravage = TIDE_RAVAGE_MOD.equals(m.name());
    if (!boost && !ravage) return false;
    String skill = boost ? TIDE_KRAKEN : TIDE_RAVAGE;
    if (!rules.enabled(skill) || !skill.equals(input.spell(input.entity(m.ability()))))
      return false;
    int actor = input.slot(m.caster());
    if (actor < 0) return false;
    if (boost) {
      if (m.parent() != m.caster()) return true;
    } else {
      if (m.parent() == m.caster()) return true;
      Entity victim = input.entity(m.parent()), source = input.entity(m.caster());
      if (integer(n(victim, "m_iTeamNum"), 0) == integer(n(source, "m_iTeamNum"), -1)) return true;
    }
    int vis =
        boost
            ? input.mask(input.entity(m.parent()))
            : input.mask(input.entity(m.parent())) & input.mask(input.entity(m.caster()));
    Object[] row =
        a(
            input.now,
            target,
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
            vis);
    journal.add(journal.links, row);
    intervals.heroEffects.put(m.serial(), row);
    tideMarks.put(m.serial(), new TideMark(m, row));
    return true;
  }

  private void updateTidehunter(int tick) throws IOException {
    for (var it = tideMarks.entrySet().iterator(); it.hasNext(); ) {
      Modifier m = it.next().getValue().mod;
      if (!tablesIn.endedMods.contains(m.serial()) && !endedUnit(m.parent())) continue;
      Object[] row = intervals.heroEffects.remove(m.serial());
      if (row != null) row[9] = input.now;
      it.remove();
    }
    // Register pre-spawned Dead in the Water anchors first so same-tick
    // melee impacts find their exact (caster, ability) unit deterministically.
    if (rules.enabled(TIDE_DEAD)) {
      for (Modifier m : tablesIn.pendingMods) {
        if (!TIDE_ANCHOR_UNIT_MOD.equals(m.name())
            || m.isAura()
            || tablesIn.endedMods.contains(m.serial())
            || !good(m.parent())
            || !good(m.caster())
            || !good(m.ability())) continue;
        tideAnchorUnits.put(
            m.parent(), new AnchorUnit(m.parent(), m.caster(), m.ability(), m.serial(), tick));
      }
      for (var it = liveTideAnchors.values().iterator(); it.hasNext(); ) {
        TideAnchor a = it.next();
        if (tablesIn.endedMods.contains(a.debuff.serial())
            || tablesIn.endedMods.contains(a.unit.serial)
            || endedUnit(a.unit.handle)
            || endedUnit(a.debuff.parent())) {
          a.finish(input.now);
          it.remove();
        } else a.sample(input.entity(a.unit.handle));
      }
      for (Modifier m : tablesIn.pendingMods) {
        if (!TIDE_DEAD_MOD.equals(m.name())
            || m.isAura()
            || tablesIn.endedMods.contains(m.serial())
            || endedUnit(m.parent())
            || liveTideAnchors.containsKey(m.serial())) continue;
        int target = input.slot(m.parent()), actor = input.slot(m.caster());
        if (target < 0
            || actor < 0
            || target == actor
            || !TIDE_DEAD.equals(input.spell(input.entity(m.ability())))) continue;
        AnchorUnit found = null;
        for (AnchorUnit u : tideAnchorUnits.values()) {
          if (u.caster != m.caster()
              || u.ability != m.ability()
              || tablesIn.endedMods.contains(u.serial)
              || endedUnit(u.handle)) continue;
          Entity anchorEnt = input.entity(u.handle);
          if (anchorEnt == null
              || (!"npc_dota_unit_tidehunter_anchor".equals(input.definition(anchorEnt))
                  && !"CDOTA_Unit_Tidehunter_Anchor".equals(name(anchorEnt)))) continue;
          if (found != null) {
            found = null;
            break;
          }
          found = u;
        }
        if (found == null) continue;
        Entity anchorEnt = input.entity(found.handle), victimEnt = input.entity(m.parent());
        Point anchorPos = position(anchorEnt);
        if (anchorPos == null) continue;
        Cast c = castIndex.byAbility.get(m.ability());
        int castId =
            c != null
                    && TIDE_DEAD.equals(c.key())
                    && c.source() == m.caster()
                    && c.ability() == m.ability()
                    && input.now - c.time() <= 4000
                ? c.id()
                : -1;
        int hp = integer(n(anchorEnt, "m_iHealth"), 16);
        liveTideAnchors.put(
            m.serial(),
            new TideAnchor(
                m,
                found,
                castId,
                actor,
                target,
                anchorPos,
                input.mask(anchorEnt),
                input.mask(victimEnt),
                hp));
        // Stop the incoming anchor projectile on the exact landing tick.
        Point victimPos = position(victimEnt);
        if (victimPos != null)
          for (var ti = travel.tracking.values().iterator(); ti.hasNext(); ) {
            Tracking tr = ti.next();
            if (tr.launch.source() == m.caster()
                && tr.launch.target() == m.parent()
                && (tr.launch.ability() == m.ability() || tr.name == journal.key(TIDE_DEAD))) {
              tr.nativeArrival(victimPos, input.mask(victimEnt));
              ti.remove();
              break;
            }
          }
      }
      for (var it = tideAnchorUnits.values().iterator(); it.hasNext(); ) {
        AnchorUnit u = it.next();
        if (tablesIn.endedMods.contains(u.serial) || endedUnit(u.handle) || tick - u.tick > 400)
          it.remove();
      }
    }
    Set<Integer> purgedHeroes = null;
    for (var entry : effects.particles.entrySet()) {
      int pid = entry.getKey();
      Particle p = entry.getValue();
      if (p.used
          || p.age != 0
          || !"tidehunter_krakenshell_purge".equals(p.name)
          || !rules.enabled(TIDE_KRAKEN)
          || !good(p.owner)) continue;
      int actor = input.slot(p.owner);
      if (actor < 0 || endedUnit(p.owner)) continue;
      Entity hero = game.hero(actor);
      Entity btn = input.findButton(hero, TIDE_KRAKEN);
      if (btn == null || integer(n(btn, "m_iLevel"), 0) <= 0) continue;
      if (purgedHeroes == null) purgedHeroes = new HashSet<>();
      purgedHeroes.add(p.owner);
      int hadPurge = Objects.equals(tideKrakenPurgeLogs.get(actor), tick) ? 1 : 0;
      journal.add(
          journal.links,
          input.now,
          actor,
          journal.key("tidehunter_kraken_shell_purge"),
          actor,
          0,
          pid,
          p.owner,
          p.owner,
          journal.key(TIDE_KRAKEN),
          input.now + 900,
          900,
          handle(btn),
          input.mask(hero),
          hadPurge);
      p.used = true;
      journal.note("tideKrakenPurges");
    }
    for (var entry : effects.particles.entrySet()) {
      int pid = entry.getKey();
      Particle p = entry.getValue();
      if (p.used) continue;
      if ("tidehunter_anchor_hero".equals(p.name)
          && p.age <= 1
          && rules.enabled(TIDE_ANCHOR)
          && good(p.owner)
          && p.rx == p.ry
          && p.rx == p.rz
          && p.rx >= 300
          && p.rx <= 2000) {
        int actor = input.slot(p.owner);
        if (actor < 0 || endedUnit(p.owner)) continue;
        Entity hero = game.hero(actor);
        Point pos = position(hero);
        if (pos == null) continue;
        int radius = Math.round(p.rx);
        Cast manual = null;
        for (var it = castIndex.recent.descendingIterator(); it.hasNext(); ) {
          Cast c = it.next();
          if (input.now - c.time() > 100) break;
          if (!TIDE_ANCHOR.equals(c.key())
              || c.source() != p.owner
              || Math.abs(c.time() - p.created) > 70
              || tideAnchorDone.contains(c.id())) continue;
          manual = c;
          break;
        }
        if (manual != null) {
          int at = Math.max(manual.time(), p.created);
          int proof =
              BattleRules.ENTITY
                  | BattleRules.PARTICLE
                  | BattleRules.SIZE
                  | BattleRules.SPECIAL
                  | BattleRules.INSTANT;
          journal.add(
              journal.regions,
              at,
              at,
              manual.id(),
              p.owner,
              pos.x(),
              pos.y(),
              radius,
              0,
              input.mask(hero),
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
              radius,
              input.now,
              input.now,
              -1);
          tideAnchorDone.add(manual.id());
          p.used = true;
          journal.note("tideAnchorManual");
        } else if (p.age == 0
            && purgedHeroes != null
            && purgedHeroes.contains(p.owner)
            && castIndex.talents.getOrDefault(p.owner, Set.of()).contains(TIDE_AUTO_SMASH_TALENT)) {
          Entity btn = input.findButton(hero, TIDE_ANCHOR);
          journal.add(
              journal.links,
              input.now,
              actor,
              journal.key("tidehunter_anchor_hero"),
              actor,
              0,
              pid,
              p.owner,
              p.owner,
              journal.key(TIDE_ANCHOR),
              input.now + 275,
              275,
              handle(btn),
              input.mask(hero),
              radius);
          p.used = true;
          journal.note("tideAnchorAuto");
        }
      } else if ("tidehunter_spell_ravage".equals(p.name)
          && p.age <= 1
          && rules.enabled(TIDE_RAVAGE)
          && good(p.caster)
          && p.origin != null) {
        Cast cast = null;
        for (var it = castIndex.recent.descendingIterator(); it.hasNext(); ) {
          Cast c = it.next();
          if (input.now - c.time() > 100) break;
          if (!TIDE_RAVAGE.equals(c.key())
              || c.source() != p.caster
              || Math.abs(c.time() - p.created) > 70
              || tideRavageDone.contains(c.id())) continue;
          cast = c;
          break;
        }
        if (cast == null) continue;
        int expected = 1250 + traits.areaBonus(cast);
        int measured = p.width > 0 ? Math.round(p.width * 2) : 0;
        if (measured < 1000
            || measured > 2500
            || Math.abs(p.rx * 4 - measured) > 2
            || Math.abs(p.speed + 32 - measured) > 2) continue;
        int radius = Math.abs(measured - expected) <= 2 ? expected : measured;
        int travel = Math.round(radius * 1000f / 725f);
        int from = Math.max(cast.time(), p.created);
        int proof =
            BattleRules.PARTICLE | BattleRules.SIZE | BattleRules.SPECIAL | BattleRules.WAVE;
        journal.add(
            journal.regions,
            from,
            from + travel,
            cast.id(),
            cast.source(),
            p.origin.x(),
            p.origin.y(),
            radius,
            travel,
            input.mask(input.entity(cast.source())),
            proof,
            from,
            List.of(),
            List.of(),
            BattleRules.RING,
            from,
            0,
            0,
            0,
            from,
            -1,
            measured,
            expected,
            from,
            from + travel,
            -1);
        tideRavageDone.add(cast.id());
        p.used = true;
        journal.note("tideRavages");
      }
    }
  }

  private void reset() {
    tideMarks.clear();
    tideAnchorUnits.clear();
    liveTideAnchors.clear();
    tideRavageDone.clear();
    tideAnchorDone.clear();
    tideKrakenPurgeLogs.clear();
  }

  private void retire(int old) {
    tideRavageDone.remove(old);
    tideAnchorDone.remove(old);
  }

  private void beforePositions(boolean synthetic) throws IOException {
    tideKrakenPurgeLogs.clear();
  }

  private void beforeStates(int tick) throws IOException {
    updateTidehunter(tick);
  }

  private void lateStatuses(Map<String, Object> out) throws IOException {
    for (TideAnchor anchor : liveTideAnchors.values()) anchor.finish(input.now + 1);
  }

  private void lastRows(Map<String, Object> out) throws IOException {
    if (!tideAnchors.isEmpty()) out.put("tideAnchors", tideAnchors);
  }

  private void beforeConnections(Map<String, Object> out) throws IOException {
    for (TideMark mark : tideMarks.values()) mark.row[9] = input.now + 1;
  }

  private void diagnostic(Map<String, Object> audit) throws IOException {
    if (game.heroNames().contains("tidehunter")
        && (rules.enabled(TIDE_GUSH)
            || rules.enabled(TIDE_KRAKEN)
            || rules.enabled(TIDE_ANCHOR)
            || rules.enabled(TIDE_RAVAGE)
            || rules.enabled(TIDE_DEAD))) audit.put("tidehunterEvidence", 1);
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
    if (game.active()
        && type.equals("modifier_remove")
        && realTarget
        && e.isModifierPurged()
        && e.hasModifierPurgeAbility()) {
      int j = input.slot(target), idx = e.getModifierPurgeAbility();
      StringTable cl = input.table("CombatLogNames");
      if (j >= 0 && cl != null && cl.hasIndex(idx) && TIDE_KRAKEN.equals(cl.getNameByIndex(idx)))
        tideKrakenPurgeLogs.put(j, t);
    }
  }

  private boolean consume(Modifier m, int tick, int j) throws IOException {
    return tidehunterModifier(m, j);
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

  private void open(Linear l) throws IOException {
    Cast cast = lineCast(l);
    String k = cast == null ? rules.linear(l.resource()) : cast.key();
    if (k == null) {
      journal.unknown("linearNoSpell", l.resource(), game.unitName(input.entity(l.source())));
      return;
    }
    int actor = input.slot(l.source());
    if (travel.linear.size() > 4096) {
      journal.note("linearOverflow");
      return;
    }
    BattleRules.Width width = cast == null ? null : rules.width(k, l.distance());
    int bonus = width == null ? 0 : traits.areaBonus(cast);
    if (width != null
        && TIDE_GUSH.equals(k)
        && !("tidehunter_gush_upgrade".equals(l.resource())
            && l.fowRadius() > 0
            && Math.abs(l.fowRadius() - (width.near() + bonus)) <= 1)) width = null;
    Object[] line =
        a(
            input.now,
            0,
            journal.key(k),
            actor,
            -1,
            2,
            cast == null ? -1 : cast.id(),
            l.source(),
            0,
            l.id(),
            l.origin().x(),
            l.origin().y(),
            l.vx(),
            l.vy(),
            l.ax(),
            l.ay(),
            l.distance(),
            l.maxSpeed(),
            width == null ? 0 : width.near() + bonus,
            width == null ? 0 : width.far() + bonus);
    travel.linearSources.put(l.id(), "tidehunter");
    if (travel.linear.put(l.id(), line) != null) journal.note("linearReuse");
  }

  private void stop(int h, Object[] row) throws IOException {
    if (row != null && (int) row[0] <= input.now) {
      // A same-tick destroy still proves a launch. A zero length
      // interval must not invent visible travel or a hit.
      row[1] = input.now;
      journal.add(journal.flights, row);
    }
  }

  private void clip(Object[] f) throws IOException {
    Object[] row = Arrays.copyOf(f, 21);
    row[1] = input.now + 1;
    row[20] = BattleRules.CLIPPED;
    journal.add(journal.flights, row);
  }

  private Cast lineCast(Linear l) {
    return matchResource(l.resource(), l.source(), 3500);
  }

  private Cast matchResource(String res, int source, int window) {
    String known = rules.linear(res);
    Cast result = null;
    for (Iterator<Cast> it = castIndex.recent.descendingIterator(); it.hasNext(); ) {
      Cast c = it.next();
      if (input.now - c.time() > window || (good(source) && source != c.source())) continue;
      if (!c.key().equals(known) && !BattleRules.matches(res, c.key())) continue;
      if (result != null && (result.source() != c.source() || result.time() == c.time()))
        return null;
      if (result == null) result = c;
    }
    return result;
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
      if (i == 3 && "tidehunter_spell_ravage".equals(p.name)) p.width = v.getX();
      if (i == 5 && "tidehunter_spell_ravage".equals(p.name)) p.speed = v.getX();
      if (i == 2 && v.getX() == v.getY() && !"tidehunter_spell_ravage".equals(p.name))
        p.width = v.getX();
      if (i == BattleRules.radiusPoint(p.name)) {
        p.rx = v.getX();
        p.ry = v.getY();
        p.rz = v.getZ();
      }
    } else if (m.hasUpdateParticleEnt()) {
      var cp = m.getUpdateParticleEnt();
      if (cp.getControlPoint() == 1) {
        p.victim = cp.getEntityHandle();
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

  private boolean endedUnit(int h) {
    return tablesIn.deleted.contains(h) || integer(n(input.entity(h), "m_iHealth"), 0) <= 0;
  }
}
