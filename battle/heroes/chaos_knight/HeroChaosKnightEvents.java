package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleCopyIndex.Replica;
import io.github.fenghanyue.dotareplay.BattleFlightIndex.Tracking;
import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.wire.dota.common.proto.DOTAModifiers.CDOTAModifierBuffTableEntry;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;

/** Match-local evidence and event handlers for chaos_knight. */
final class HeroChaosKnightEvents {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattlePositions actors;
  private final BattleCastIndex castIndex;
  private final BattleStatusInput tablesIn;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleParticles effects;
  private final BattleCopyIndex copyRows;
  private final BattleIntervals intervals;
  private final BattleMarkers markers;
  private final BattleFlightIndex travel;
  private final BattleCopyEvents lineage;
  private final BattleHitEvents damageIn;

  static void install(BattleRegistry registry) {
    new HeroChaosKnightEvents(registry);
  }

  private HeroChaosKnightEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    actors = registry.require(BattlePositions.class);
    castIndex = registry.require(BattleCastIndex.class);
    tablesIn = registry.require(BattleStatusInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    effects = registry.require(BattleParticles.class);
    copyRows = registry.require(BattleCopyIndex.class);
    intervals = registry.require(BattleIntervals.class);
    markers = registry.require(BattleMarkers.class);
    travel = registry.require(BattleFlightIndex.class);
    lineage = registry.require(BattleCopyEvents.class);
    damageIn = registry.require(BattleHitEvents.class);
    registry.require(BattleCycle.class).beforeLogs.on("chaos_knight", 30, this::beforeLogs);
    registry
        .require(BattleLogEvents.class)
        .combat
        .on("chaos_knight", 0, this::combat, "modifier_add", "modifier_remove");
    registry.require(BattleCopyEvents.class).table.on("chaos_knight", 0, this::table);
    registry.require(BattleCopyEvents.class).phaseEnd.on("chaos_knight", this::phaseEnd);
    registry.require(BattleCopyEvents.class).begin.on("chaos_knight", 10, this::begin);
    registry.require(BattleCopyEvents.class).explicit.on("chaos_knight", 0, this::explicit);
    registry.require(BattleCopyEvents.class).implicit.on("chaos_knight", 0, this::implicit);
    registry.require(BattleCopyEvents.class).assigned.on("chaos_knight", this::assigned);
    registry.require(BattleCopyEvents.class).record.on("chaos_knight", this::record);
    registry.require(BattleHitEvents.class).observed.on("chaos_knight", this::observed);
  }

  // Rift particles identify participants during the cast point. Keep
  // refreshing their positions until a successful cast, including creeps.
  private record RiftUnit(int seen, Point point, int vis) {}

  private final Map<Integer, RiftUnit> gathering = new LinkedHashMap<>();
  private final Map<Integer, Integer> riftStarts = new HashMap<>();

  private void knightTick(int tick) throws IOException {
    int source = handle(game.hero(knight));
    for (Modifier m : tablesIn.pendingMods) {
      if (m.caster() != source || tablesIn.endedMods.contains(m.serial())) continue;
      if (m.name().equals("modifier_chaos_knight_armageddon_windup") && m.parent() == source)
        beginPhase(m, knight, CHARGE, 0);
      if (m.name().equals("modifier_chaos_knight_armageddon_charge") && m.parent() == source)
        beginPhase(m, knight, CHARGE, 1);
      if (m.name().equals("modifier_chaos_knight_armageddon_formation")
          && copyRows.copies.containsKey(m.parent())) beginPhase(m, knight, CHARGE, 2);
    }
    if (!rules.enabled(RIFT)) return;
    for (Particle p : effects.particles.values())
      if (p.age == 0
          && p.caster == source
          && good(p.binding)
          && (p.name.equals(RIFT) || p.name.equals(RIFT + "_lite")))
        riftStarts.put(p.binding, input.now);
    Cast c = castIndex.closest(RIFT, source, 0, 100);
    if (c != null && c.tick() == tick) {
      for (Modifier m : tablesIn.pendingMods)
        if (m.caster() == source
            && m.ability() == c.ability()
            && m.name().equals("modifier_chaos_knight_reality_rift_debuff")
            && (!good(c.target()) || m.parent() == c.target())) {
          for (var pair : gathering.entrySet()) {
            int id = pair.getKey();
            RiftUnit old = pair.getValue();
            Entity unit = input.entity(id);
            Point to = position(unit);
            if (old.seen + 100 < input.now || to == null || old.point.distance(to) < 2) continue;
            int role = id == source ? 0 : id == m.parent() ? 1 : 2;
            if (role == 2 && !copyRows.copies.containsKey(id)) continue;
            int j = input.slot(id);
            if (j >= 0) {
              actors.instantCuts.add(j);
              actors.paths[j].at(c.time(), to, input.mask(unit), true);
            }
            phase(
                c.time(),
                c.time() + 1,
                knight,
                RIFT,
                id,
                j,
                old.point,
                to,
                old.vis & input.mask(unit),
                0,
                role);
          }
          break;
        }
      gathering.clear();
      riftStarts.clear();
    }
    riftStarts
        .entrySet()
        .removeIf(
            pair -> pair.getValue() + 900 < input.now || tablesIn.deleted.contains(pair.getKey()));
    gathering.clear();
    for (int id : riftStarts.keySet()) {
      Entity unit = input.entity(id);
      Point point = position(unit);
      if (point != null) gathering.put(id, new RiftUnit(input.now, point, input.mask(unit)));
    }
  }

  private static final String CK = "chaos_knight",
      PHANTASM = "chaos_knight_phantasm",
      BOLT = "chaos_knight_chaos_bolt",
      RIFT = "chaos_knight_reality_rift",
      CHARGE = "chaos_knight_armageddon";
  private int knight = -1;

  private void beforeLogs(int t) throws IOException {
    if (t == game.startTick()) knight = input.slot(CK);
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
        && "chaos_knight".equals(actor)
        && (type.equals("modifier_add") || type.equals("modifier_remove")))
      intervals.stateTimes.put(type + k, input.logTime(e));
  }

  private boolean table(String k, CDOTAModifierBuffTableEntry entry) {
    return knight >= 0 && "modifier_illusion".equals(k);
  }

  private boolean phaseEnd(Object[] row, int end, boolean closing) throws IOException {
    Modifier m = (Modifier) row[3];
    Entity unit = input.entity(m.parent());
    if (!closing && !tablesIn.endedMods.contains(m.serial()) && awake(unit)) return false;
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
    vanish(knight, PHANTASM, tick);
    // Scepter can also take living allies out of the world.
    if (knight >= 0) {
      for (int j = 0; j < 10; j++)
        if (!lineage.self(j) && j != knight && copyRows.vanished.containsKey(j))
          vanish(j, PHANTASM, tick);
      for (Modifier m : tablesIn.pendingMods) {
        if (m.caster() != handle(game.hero(knight)) || !m.name().equals("modifier_" + PHANTASM))
          continue;
        int j = input.slot(m.parent());
        if (j < 0
            || j == knight
            || !absent(input.entity(m.parent()))
            || copyRows.vanished.containsKey(j)) continue;
        copyRows.vanished.put(j, input.now);
        copyRows.departure.put(j, actors.previous[j]);
        actors.instantCuts.add(j);
      }
    }
    if (knight >= 0) knightTick(tick);
  }

  private String explicit(int actor, int model, int owner, Birth b, Entity unit) {
    // Scepter copies name the allied hero as caster of both
    // modifiers, but the ability handle belongs to Chaos Knight.
    String skill = null;
    if (knight >= 0)
      for (Modifier m : tablesIn.pendingMods) {
        if (m.parent() != b.parent()
            || !PHANTASM.equals(input.spell(input.entity(m.ability())))
            || handle(input.findButton(game.hero(knight), PHANTASM)) != m.ability()) continue;
        if (m.name().equals("modifier_chaos_knight_phantasm_illusion")) skill = PHANTASM;
        if (m.name().equals("modifier_chaos_knight_phantasm_illusion_shard")) skill = BOLT;
      }
    return skill;
  }

  private boolean implicit(int actor, int model, int owner) {
    return actor == model && actor == knight;
  }

  private String assigned(int actor, String skill, Birth b, Entity unit) {
    if (actor == knight && copyRows.vanished.containsKey(actor) && skill == null) skill = PHANTASM;
    return skill;
  }

  private final class Formation extends Replica {
    final List<Integer> track = new ArrayList<>();
    Point last;
    private int stamp = -1;

    Formation(Birth b, int model, int owner, Entity e, String skill, int start) {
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
    Replica copy = new Formation(b, model, owner, unit, skill, from);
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
      if (BOLT.equals(l.name()) && rules.enabled(l.name())) {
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
