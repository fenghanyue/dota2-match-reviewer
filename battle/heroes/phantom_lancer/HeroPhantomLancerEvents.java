package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleCopyIndex.Replica;
import io.github.fenghanyue.dotareplay.BattleFlightIndex.Tracking;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.wire.dota.common.proto.DOTAModifiers.CDOTAModifierBuffTableEntry;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;

/** Match-local evidence and event handlers for phantom_lancer. */
final class HeroPhantomLancerEvents {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattlePositions actors;
  private final BattleCastIndex castIndex;
  private final BattleStatusInput tablesIn;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleCopyIndex copyRows;
  private final BattleIntervals intervals;
  private final BattleMarkers markers;
  private final BattleFlightIndex travel;
  private final BattleHitEvents damageIn;

  static void install(BattleRegistry registry) {
    new HeroPhantomLancerEvents(registry);
  }

  private HeroPhantomLancerEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    actors = registry.require(BattlePositions.class);
    castIndex = registry.require(BattleCastIndex.class);
    tablesIn = registry.require(BattleStatusInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    copyRows = registry.require(BattleCopyIndex.class);
    intervals = registry.require(BattleIntervals.class);
    markers = registry.require(BattleMarkers.class);
    travel = registry.require(BattleFlightIndex.class);
    damageIn = registry.require(BattleHitEvents.class);
    registry.require(BattleCycle.class).beforeLogs.on("phantom_lancer", 30, this::beforeLogs);
    registry
        .require(BattleLogEvents.class)
        .combat
        .on("phantom_lancer", 0, this::combat, "modifier_add", "modifier_remove");
    registry.require(BattleCopyEvents.class).table.on("phantom_lancer", 0, this::table);
    registry.require(BattleCopyEvents.class).annotate.on("phantom_lancer", this::annotate);
    registry.require(BattleCopyEvents.class).phaseEnd.on("phantom_lancer", this::phaseEnd);
    registry.require(BattleCopyEvents.class).self.on("phantom_lancer", 0, this::self);
    registry.require(BattleCopyEvents.class).begin.on("phantom_lancer", 0, this::begin);
    registry.require(BattleCopyEvents.class).begin.on("phantom_lancer", 20, this::rush);
    registry.require(BattleCopyEvents.class).implicit.on("phantom_lancer", 0, this::implicit);
    registry.require(BattleCopyEvents.class).assigned.on("phantom_lancer", this::assigned);
    registry.require(BattleCopyEvents.class).record.on("phantom_lancer", this::record);
    registry.require(BattleHitEvents.class).observed.on("phantom_lancer", this::observed);
  }

  private static final String PL = "phantom_lancer",
      LANCE = "phantom_lancer_spirit_lance",
      DOPPEL = "phantom_lancer_doppelwalk",
      RUSH = "phantom_lancer_phantom_edge",
      JUXTA = "phantom_lancer_juxtapose";
  private int lancer = -1;

  private void beforeLogs(int t) throws IOException {
    if (t == game.startTick()) lancer = input.slot(PL);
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
        && realActor
        && realTarget
        && k != null
        && "phantom_lancer".equals(actor)
        && (type.equals("modifier_add") || type.equals("modifier_remove")))
      intervals.stateTimes.put(type + k, input.logTime(e));
  }

  private static final long UNIT_INVISIBLE = 1L << 7;

  private boolean table(String k, CDOTAModifierBuffTableEntry entry) {
    return lancer >= 0 && "modifier_illusion".equals(k);
  }

  private void annotate(String k, CDOTAModifierBuffTableEntry entry) {
    if ("modifier_phantom_lancer_juxtapose_illusion".equals(k))
      copyRows.variants.put(entry.getParent(), entry.getStackCount());
  }

  private boolean phaseEnd(Object[] row, int end, boolean closing) throws IOException {
    Modifier m = (Modifier) row[3];
    Entity unit = input.entity(m.parent());
    if (!closing
        && !tablesIn.endedMods.contains(m.serial())
        && awake(unit)
        && (!JUXTA.equals(row[2])
            || n(unit, "m_nUnitState64") != null
                && (n(unit, "m_nUnitState64").longValue() & UNIT_INVISIBLE) != 0)) return false;
    int stop = closing ? end : eventTime("modifier_remove", m.name());
    phase(
        (int) row[0],
        stop,
        (int) row[1],
        (String) row[2],
        m.parent(),
        input.slot(m.parent()),
        (Point) row[4],
        position(unit),
        (int) row[5],
        m.duration(),
        (int) row[6]);
    return true;
  }

  private boolean self(int slot) {
    return slot == lancer;
  }

  private void vanish(int j, String skill, int tick) throws IOException {
    if (j < 0 || !rules.enabled(skill)) return;
    Entity e = game.hero(j);
    if (copyRows.vanished.containsKey(j)) {
      if (absent(e) && awake(e)) return;
      phase(
          copyRows.vanished.remove(j),
          input.now,
          j,
          skill,
          handle(e),
          j,
          copyRows.departure.remove(j),
          awake(e) ? position(e) : null,
          input.mask(e),
          0,
          0);
      actors.instantCuts.add(j);
    }
    if (!absent(e)) return;
    Cast c = castIndex.closest(skill, handle(e), 0, 100);
    if (c != null && c.tick() == tick && c.slot() == j) {
      copyRows.vanished.put(j, Math.min(c.time(), input.now));
      copyRows.departure.put(j, actors.previous[j]);
      actors.instantCuts.add(j);
    }
  }

  private void begin(int tick) throws IOException {
    vanish(lancer, DOPPEL, tick);
  }

  private void rush(int tick) throws IOException {
    for (Modifier m : tablesIn.pendingMods) {
      if (tablesIn.endedMods.contains(m.serial())) continue;
      if (lancer >= 0 && input.slot(m.parent()) == lancer && m.caster() == m.parent()) {
        if (m.name().equals("modifier_phantom_lancer_phantom_edge_boost"))
          beginPhase(m, lancer, RUSH, 0);
        if (m.name().equals("modifier_phantom_lancer_juxtapose_invisibility")
            && n(input.entity(m.parent()), "m_nUnitState64") != null
            && (n(input.entity(m.parent()), "m_nUnitState64").longValue() & UNIT_INVISIBLE) != 0)
          beginPhase(m, lancer, JUXTA, 0);
      }
    }
  }

  private boolean implicit(int actor, int model, int owner) {
    return actor == model && actor == lancer;
  }

  private String assigned(int actor, String skill, Birth b, Entity unit) {
    if (actor == lancer)
      for (Modifier m : tablesIn.pendingMods)
        if (m.caster() == b.creator() && m.name().equals("modifier_phantom_lancer_spirit_lance"))
          skill = LANCE;
    if (actor == lancer) {
      if (absent(unit) && copyRows.vanished.containsKey(actor)) skill = DOPPEL;
      else if (skill == null && copyRows.variants.containsKey(b.parent())) skill = JUXTA;
    }
    return skill;
  }

  private final class Double extends Replica {
    final List<Integer> track = new ArrayList<>();
    Point last;
    private int stamp = -1;

    Double(Birth b, int model, int owner, Entity e, String skill, int start) {
      super(
          b,
          model,
          owner,
          skill,
          start,
          integer(n(e, "m_iPlayerID"), -1),
          copyRows.variants.getOrDefault(b.parent(), -1));
    }

    void sample(Entity unit, int t) throws IOException {
      Point pos = position(unit);
      if (pos == null || t < from) return;
      hp = integer(n(unit, "m_iHealth"), 0);
      max = integer(n(unit, "m_iMaxHealth"), 0);
      int state =
          input.mask(unit)
              | (absent(unit) ? 16 : 0)
              | (max > 0 && hp > 0
                  ? Math.min(100, Math.max(1, Math.round(hp * 100f / max))) << 5
                  : 0);
      if (last != null
          && flags == state
          && (last.near(pos) || t - stamp < 64 && last.distance(pos) < 90)) return;
      if (t == stamp) track.subList(track.size() - 4, track.size()).clear();
      else journal.point();
      track.add(t);
      track.add(x(pos));
      track.add(y(pos));
      track.add(state);
      last = pos;
      flags = state;
      stamp = t;
    }

    void close(int end) throws IOException {
      trimAfter(track, 4, end - 1);
      if (!track.isEmpty() && end > from)
        journal.add(
            markers.replicas,
            from,
            end,
            model,
            owner,
            controller,
            birth.parent(),
            birth.serial(),
            journal.key(skill),
            birth.creator(),
            variant,
            track);
    }

    boolean update(Entity unit) throws IOException {
      if (unit == null
          || tablesIn.deleted.contains(birth.parent())
          || tablesIn.endedMods.contains(birth.serial())
          || integer(n(unit, "m_iHealth"), 1) <= 0
          || integer(n(unit, "m_lifeState"), 0) != 0
          || input.slot(integer(n(unit, "m_hReplicatingOtherHeroModel"), 0)) != model) {
        close(input.now);
        return true;
      }
      sample(unit, input.now);
      return false;
    }
  }

  private void record(int actor, int model, int owner, String skill, Entity unit, int tick, Birth b)
      throws IOException {
    if (owner < 0
        || integer(n(unit, "m_iTeamNum"), 0) != integer(n(game.hero(actor), "m_iTeamNum"), -1))
      return;
    Replica old = copyRows.copies.get(b.parent());
    if (old != null && old.birth.serial() == b.serial()) return;
    if (old != null) old.close(input.now);
    int from = input.now;
    if (actor == lancer && JUXTA.equals(skill)) {
      Cast c = castIndex.closest(skill, handle(game.hero(actor)), 0, 70);
      if (c != null && c.tick() == tick) from = Math.min(input.now, c.time());
    }
    Replica copy = new Double(b, model, owner, unit, skill, from);
    copyRows.copies.put(b.parent(), copy);
    copy.sample(unit, from);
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
      if (LANCE.equals(l.name()) && rules.enabled(l.name())) {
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

  private void beginPhase(Modifier m, int actor, String skill, int detail) {
    Point p = position(input.entity(m.parent()));
    int from = eventTime("modifier_add", m.name());
    copyRows.livePhases.put(
        m.serial(), a(from, actor, skill, m, p, input.mask(input.entity(m.parent())), detail));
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

  private static boolean absent(Entity e) {
    Number state = n(e, "m_nUnitState64");
    return state != null && (state.longValue() & (1L << 33)) != 0;
  }
}
