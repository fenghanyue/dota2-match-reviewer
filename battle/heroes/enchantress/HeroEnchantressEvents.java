package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleFlightIndex.Tracking;
import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.wire.dota.common.proto.DOTAModifiers.CDOTAModifierBuffTableEntry;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;

/** Match-local evidence and event handlers for enchantress. */
final class HeroEnchantressEvents {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattleCastIndex castIndex;
  private final BattleStatusInput tablesIn;
  private final BattleLaunchInput launchData;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleRegions areaRows;
  private final BattleIntervals intervals;
  private final BattleFlightIndex travel;
  private final BattleHitEvents damageIn;
  private final BattleLaunchEvents flying;

  static void install(BattleRegistry registry) {
    new HeroEnchantressEvents(registry);
  }

  private HeroEnchantressEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    castIndex = registry.require(BattleCastIndex.class);
    tablesIn = registry.require(BattleStatusInput.class);
    launchData = registry.require(BattleLaunchInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    areaRows = registry.require(BattleRegions.class);
    intervals = registry.require(BattleIntervals.class);
    travel = registry.require(BattleFlightIndex.class);
    damageIn = registry.require(BattleHitEvents.class);
    flying = registry.require(BattleLaunchEvents.class);
    registry.require(BattleCycle.class).reset.on("enchantress", 0, this::reset);
    registry.require(BattleTableEvents.class).refresh.on("enchantress", this::refresh);
    registry.require(BattleTableEvents.class).forget.on("enchantress", this::forget);
    registry.require(BattleTableEvents.class).motionOrigin.on("enchantress", this::motionOrigin);
    registry
        .require(BattleObjectEvents.class)
        .afterModifiers
        .on("enchantress", 21, this::afterModifiers);
    registry.require(BattleModifierEvents.class).consume.on("enchantress", 40, this::consume);
    registry.require(BattleHitEvents.class).observed.on("enchantress", this::observed);
    registry
        .require(BattleLaunchEvents.class)
        .beforeUpdate
        .on("enchantress", 0, this::beforeUpdate);
    registry.require(BattleLaunchEvents.class).launch.on("enchantress", this::launch);
    registry.require(BattleTableEvents.class).endAt.on("enchantress", this::endAt);
  }

  private Number lastEnchAttack;
  private int lastEnchSource;
  private final Deque<Tracking> enchArrivals = new ArrayDeque<>();

  private static boolean impetusShot(Launch l) {
    return l.attack() && (IMPETUS.equals(l.resource()) || l.resource().startsWith("ench_impetus"));
  }

  // Sproink fires Impetus halfway through its native hop. An extra
  // packet of delay is possible. Accept it only if the ordinary attack
  // clock still belongs to the preceding shot from the same full handle.
  private Cast hopShot(Launch shot) {
    Number attack = n(input.entity(shot.source()), "m_flLastAttackTime");
    boolean extra =
        lastEnchSource == shot.source() && attack != null && attack.equals(lastEnchAttack);
    lastEnchAttack = attack;
    lastEnchSource = shot.source();
    if (!impetusShot(shot) || !rules.enabled(HOP)) return null;
    for (ArcMotion a : arcs.values())
      if (a.stage == 5 && a.cast.source() == shot.source() && a.mod.duration() > 0) {
        int delay = input.now - a.start - a.mod.duration() / 2;
        if (delay < -35 || delay > (extra ? 68 : 35)) return null;
        // An ordinary projectile can leave with the two bonus ones.
        // Do not guess which two are the extra attacks in that case.
        int count = 0;
        for (Launch l : launchData.launches)
          if (l.attack() && l.source() == shot.source() && impetusShot(l) && ++count > 2)
            return null;
        return a.cast;
      }
    return null;
  }

  private void hopHit(Log l, int actor, int victim, Point point, Object[] hit) throws IOException {
    Tracking only = null;
    for (Tracking tr : travel.tracking.values())
      if (impetusShot(tr.launch)
          && tr.actor == actor
          && tr.launch.target() == victim
          && tr.launch.source() == handle(game.hero(actor))
          && tr.impact < 0
          && tr.from < l.time()
          && tr.pos.distance(point) <= tr.launch.speed() * .2) {
        if (only != null) return;
        only = tr;
      }
    // A combat event can arrive in the next packet with the exact
    // timestamp of an already closed flight. Never revive a dodge.
    for (Tracking tr : enchArrivals)
      if (tr.actor == actor
          && tr.launch.target() == victim
          && tr.launch.source() == handle(game.hero(actor))
          && (int) tr.emitted[1] == l.time()
          && tr.impact < 0
          && tr.pos.distance(point) <= tr.launch.speed() * .2) {
        if (only != null) return;
        only = tr;
      }
    if (only == null
        || only.castId < 0
        || !journal.casts.get(only.castId)[1].equals(journal.key(HOP))) return;
    only.impact = l.time();
    if (only.emitted != null) only.emitted[15] = 4;
    else only.path.at(l.time(), point, input.mask(input.entity(victim)), false);
    hit[13] = only.castId;
  }

  private static final String HOP = "enchantress_bunny_hop",
      IMPETUS = "enchantress_impetus",
      FRIENDS = "enchantress_little_friends",
      ENCHANT = "enchantress_enchant";

  private void reset() {
    arcOrigins.clear();
    arcs.clear();
    targetCreation.clear();
    lastEnchAttack = null;
    lastEnchSource = 0;
    enchArrivals.clear();
  }

  private final Map<Integer, Float> targetCreation = new HashMap<>();

  private boolean refresh(int id, String k, CDOTAModifierBuffTableEntry entry, Modifier old) {
    if (entry != null
        && ("modifier_enchantress_enchant_slow".equals(k))
        && entry.hasCreationTime()) {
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

  private void motionOrigin(Modifier mod) {
    // The first entity update has already moved the unit by the end
    // of this packet. Retain the point before motion, including creeps.
    if (game.active() && arcStage(mod) > 0) {
      Entity unit = input.entity(mod.parent());
      arcOrigins.put(mod.serial(), new ArcOrigin(position(unit), input.mask(unit)));
    }
  }

  private record ArcOrigin(Point point, int visibility) {}

  private record ArcMotion(
      Cast cast, Modifier mod, int stage, int target, int start, ArcOrigin origin, Area track) {}

  private final Map<Integer, ArcOrigin> arcOrigins = new HashMap<>();
  private final Map<Integer, ArcMotion> arcs = new LinkedHashMap<>();

  private static int arcStage(Modifier m) {
    return switch (m.name()) {
      case "modifier_enchantress_bunny_hop" -> 5;
      default -> 0;
    };
  }

  private void startArc(Modifier m, int tick) throws IOException {
    int stage = arcStage(m);
    ArcOrigin origin = arcOrigins.remove(m.serial());
    Cast c = castIndex.byAbility.get(m.ability());
    if (origin == null
        || origin.point == null
        || c == null
        || c.source() != m.caster()
        || c.slot() < 0
        || (c.flags() & 33) != 0
        || !rules.enabled(c.key())
        || input.now - c.time() > 2000
        || !"enchantress".equals(game.heroName(c.slot()))
        || !HOP.equals(c.key())) return;
    if (m.parent() != m.caster()) return;
    int target = input.slot(m.parent()),
        start = tick == c.tick() ? c.time() : Math.max(c.time(), input.now);
    Area track =
        target < 0
            ? areaRows.begin(
                c,
                m.parent(),
                m.serial(),
                start,
                0,
                origin.point,
                BattleRules.ENTITY | BattleRules.SPECIAL)
            : null;
    arcs.put(m.serial(), new ArcMotion(c, m, stage, target, start, origin, track));
  }

  private void finishArc(ArcMotion a, int end, Point to, int visibility) throws IOException {
    Point from = a.origin.point;
    Modifier m = a.mod;
    if (to == null || end <= a.start || from.near(to)) return;
    if (a.track != null)
      journal.add(
          journal.regions,
          a.start,
          end,
          a.cast.id(),
          m.parent(),
          x(from),
          y(from),
          0,
          0,
          a.origin.visibility,
          a.track.evidence,
          a.start,
          a.track.changes,
          List.of(),
          BattleRules.BAND,
          a.start,
          m.serial());
    journal.add(
        journal.moves,
        a.start,
        end,
        a.cast.id(),
        a.target,
        x(from),
        y(from),
        x(to),
        y(to),
        visibility & a.origin.visibility,
        m.parent(),
        a.stage,
        m.serial());
  }

  private void updateArcs() throws IOException {
    arcOrigins.clear();
    for (var it = arcs.values().iterator(); it.hasNext(); ) {
      ArcMotion a = it.next();
      Modifier m = a.mod;
      if (a.track != null && input.now >= a.start) a.track.sample();
      if (!tablesIn.endedMods.contains(m.serial())
          && !tablesIn.deleted.contains(m.parent())
          && input.now - a.start < 3000) continue;
      it.remove();
      Entity unit = input.entity(m.parent());
      if (tablesIn.endedMods.contains(m.serial()))
        finishArc(a, input.now, position(unit), input.mask(unit));
    }
  }

  private void afterModifiers(int tick) throws IOException {
    if (!arcs.isEmpty() || !arcOrigins.isEmpty()) updateArcs();
  }

  private boolean consume(Modifier m, int tick, int j) throws IOException {
    if (arcStage(m) > 0) {
      startArc(m, tick);
      return true;
    }
    if (m.isAura() || m.duration() <= 0) return false;
    int actor = input.slot(m.caster()), target = input.slot(m.parent());
    if (actor < 0 || target < 0) return false;
    String skill =
        switch (m.name()) {
          case "modifier_enchantress_enchant_slow" -> ENCHANT;
          case "modifier_rooted_undispellable", "modifier_enchantress_little_friends_aura" ->
              FRIENDS;
          default -> null;
        };
    if (skill == null
        || !skill.startsWith(game.heroName(actor) + "_")
        || !rules.enabled(skill)
        || !skill.equals(input.spell(input.entity(m.ability())))) return false;
    timedLink(m, target, actor, skill, tick);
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
      if (IMPETUS.equals(l.name())
          && l.amount() > 0
          && target >= 0
          && actor >= 0
          && "enchantress".equals(game.heroName(actor))
          && rules.enabled(HOP))
        hopHit(l, actor, victim, p, journal.hits.get(journal.hits.size() - 1));
    }
  }

  private void beforeUpdate() throws IOException {
    while (!enchArrivals.isEmpty() && input.now - (int) enchArrivals.peekFirst().emitted[1] > 80)
      enchArrivals.removeFirst();
  }

  private void launch(
      Launch l, String k, Entity source, Entity dest, Point p, int actor, int target)
      throws IOException {
    if (dest == null || p == null || position(dest) == null) {
      journal.note("missingEndpoints");
      return;
    }
    actor = flying.actor(l, actor);
    if (actor == -2) return;
    Cast c = null;
    if (!l.attack()) {
      String bounce =
          l.origin() != null && l.source() == 0 && l.ability() == 0
              ? rules.talentFlight(l.resource(), l.speed(), castIndex.talents.values())
              : null;
      if (bounce != null) {
        // The talent identifies the effect, not a particular
        // active cast or the hero who owned the previous target.
        k = bounce;
      } else if (k != null) c = castIndex.closest(k, l.source(), l.ability(), 3500);
      else c = matchResource(l.resource(), l.source(), 6000);
      if (c != null) {
        k = c.key();
        if (!good(l.source()) || l.source() == c.source()) actor = c.slot();
      }
      if (k == null) k = rules.linear(l.resource());
      if (k == null) {
        journal.unknown("trackingNoSpell", l.resource(), game.unitName(source));
        return;
      }
    } else if (actor < 0) return;
    else if ("enchantress".equals(game.heroName(actor))) {
      Cast hop = hopShot(l);
      if (hop != null && target >= 0) {
        c = hop;
        k = IMPETUS;
      }
    }
    int vis = input.mask(source) & input.mask(dest);
    if (travel.tracking.size() > 4096 || travel.tracking.containsKey(l.id())) {
      journal.note("trackingReuse");
      return;
    }
    // A targeted projectile with the very same ability and actor is
    // stronger evidence than an order, including a missing log target.
    if (c != null
        && !good(c.target())
        && l.source() == c.source()
        && l.ability() == c.ability()
        && Math.abs(c.time() - input.now) <= 70
        && good(l.ability())) {
      Object[] row = journal.casts.get(c.id());
      if ((int) row[16] == 0) {
        Point aim = position(dest);
        row[3] = target;
        row[7] = l.target();
        row[16] = BattleRules.PROJECTILE;
        row[17] = x(aim);
        row[18] = y(aim);
        row[19] = Math.max(c.time(), input.now);
      } else if ((int) row[7] != l.target()) {
        row[3] = -1;
        row[7] = 0;
        row[16] = -1;
        row[17] = 0;
        row[18] = 0;
      }
    }
    Flight track = new Flight(l, p, actor, target, c == null ? -1 : c.id(), journal.key(k), vis);
    travel.tracking.put(l.id(), track);
  }

  private final class Flight extends Tracking {
    Flight(Launch m, Point p, int j, int k, int cast, int id, int vis) throws IOException {
      this(m, p, j, k, cast, id, vis, HeroEnchantressEvents.this.input.now);
    }

    Flight(Launch m, Point p, int j, int k, int cast, int id, int vis, int at) throws IOException {
      super(game.profile, "enchantress", journal, m, p, j, k, cast, id, vis, at);
      path.at(at, p, vis, false);
    }

    void truncate() throws IOException {
      finish(input.now + 1, 5);
    }

    @Override
    boolean advance() throws IOException {
      Entity dest = input.entity(launch.target());
      Point end = position(dest);
      Boolean dodge = launchData.dodges.get(launch.target());
      boolean dodged = dodge != null && launch.dodgeable() && (!dodge || launch.attack());
      int reason = 0;
      if (impact > from) reason = 4;
      else if (dodged) reason = 2;
      else if (end == null
          || tablesIn.deleted.contains(launch.target())
          || input.now - from > 15000) reason = 3;
      else {
        double length = pos.distance(end), step = (input.now - last) * launch.speed() / 1000d;
        if (step >= length) {
          pos = end;
          reason = 1;
        } else if (length > 0)
          pos =
              new Point(
                  (float) (pos.x() + (end.x() - pos.x()) * step / length),
                  (float) (pos.y() + (end.y() - pos.y()) * step / length));
        path.at(input.now, pos, input.mask(dest), false);
        last = input.now;
      }
      if (reason == 0) return false;
      if (input.now > from) finish(reason == 4 ? impact : input.now, reason);
      return true;
    }

    void publish(int end, int reason) throws IOException {
      emitted =
          a(
              from,
              end,
              name,
              actor,
              target,
              launch.attack() ? 0 : 1,
              castId,
              launch.source(),
              launch.target(),
              launch.id(),
              origin.ix(),
              origin.iy(),
              launch.speed(),
              path.data,
              visibility,
              reason,
              launch.ability());
      journal.add(journal.flights, emitted);
      if (reason == 1
          && target >= 0
          && actor >= 0
          && impetusShot(launch)
          && "enchantress".equals(game.heroName(actor))
          && rules.enabled(HOP)) enchArrivals.addLast(this);
    }

    void nativeArrival(Point destination, int destinationMask) throws IOException {
      if (input.now < from) return;
      // Point-blank legs can be emitted and complete within one
      // packet. Keep the real hop without creating a visible frame.
      path.at(input.now, destination, destinationMask, false);
      if (emitted == null) finish(input.now, 1);
      else {
        emitted[1] = input.now;
        emitted[15] = 1;
      }
    }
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
    intervals.register("enchantress", m);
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
