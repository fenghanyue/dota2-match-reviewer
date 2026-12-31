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

/** Match-local evidence and event handlers for vengefulspirit. */
final class HeroVengefulspiritEvents {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattlePositions actors;
  private final BattleCastIndex castIndex;
  private final BattleStatusInput tablesIn;
  private final BattleLaunchInput launchData;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleCopyIndex copyRows;
  private final BattleIntervals intervals;
  private final BattleMarkers markers;
  private final BattleFlightIndex travel;
  private final BattleLaunchEvents flying;

  static void install(BattleRegistry registry) {
    new HeroVengefulspiritEvents(registry);
  }

  private HeroVengefulspiritEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    actors = registry.require(BattlePositions.class);
    castIndex = registry.require(BattleCastIndex.class);
    tablesIn = registry.require(BattleStatusInput.class);
    launchData = registry.require(BattleLaunchInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    copyRows = registry.require(BattleCopyIndex.class);
    intervals = registry.require(BattleIntervals.class);
    markers = registry.require(BattleMarkers.class);
    travel = registry.require(BattleFlightIndex.class);
    flying = registry.require(BattleLaunchEvents.class);
    registry.require(BattleActors.class).withoutOrder.on("vengefulspirit", this::withoutOrder);
    registry.require(BattleReleases.class).accepted.on("vengefulspirit", this::accepted);
    registry.require(BattleCycle.class).reset.on("vengefulspirit", 0, this::reset);
    registry.require(BattleCycle.class).beforeLogs.on("vengefulspirit", 30, this::beforeLogs);
    registry.require(BattleCycle.class).afterLogs.on("vengefulspirit", 10, this::afterLogs);
    registry.require(BattleModifierEvents.class).consume.on("vengefulspirit", 60, this::consume);
    registry.require(BattleCopyEvents.class).annotate.on("vengefulspirit", this::annotate);
    registry.require(BattleCopyEvents.class).begin.on("vengefulspirit", 30, this::begin);
    registry.require(BattleCopyEvents.class).original.on("vengefulspirit", 0, this::original);
    registry
        .require(BattleLaunchEvents.class)
        .beforeUpdate
        .on("vengefulspirit", 10, this::beforeUpdate);
    registry.require(BattleLaunchEvents.class).launch.on("vengefulspirit", this::launch);
    registry.require(BattleTableEvents.class).endAt.on("vengefulspirit", this::endAt);
  }

  private static final String VS = "vengefulspirit",
      VS_MISSILE = VS + "_magic_missile",
      VS_WAVE = VS + "_wave_of_terror",
      VS_SWAP = VS + "_nether_swap",
      VS_SHADOW = VS + "_command_aura",
      VS_UNIT = "CDOTA_Unit_Hero_VengefulSpirit",
      VS_SHADOW_MOD = "modifier_vengefulspirit_hybrid_special";
  private int vsSlot = -1;

  private record VengePosition(Point point, int mask) {}

  private final Map<Integer, VengePosition> vsPrevious = new HashMap<>();
  private final List<VengeSwap> vsSwaps = new ArrayList<>();

  private record VengeSwap(Cast cast, int target, VengePosition source, VengePosition dest) {}

  private boolean vsSpell(String k) {
    return VS_MISSILE.equals(k) || VS_WAVE.equals(k) || VS_SWAP.equals(k);
  }

  private boolean vsBody(int j) {
    return j >= 0 && j < game.count() && VS.equals(game.heroName(j));
  }

  private Replica vsCopy(int handle) {
    Replica r = copyRows.copies.get(handle);
    return r != null && VS_SHADOW.equals(r.skill) ? r : null;
  }

  private boolean vsExchange(Point from, Point to, Point a, Point b) {
    return from != null
        && to != null
        && a != null
        && b != null
        && from.distance(to) >= 24
        && from.distance(b) <= 72
        && to.distance(a) <= 72;
  }

  private int vsSource(Log l, int victim) {
    if (!VS.equals(l.actor()) || !vsSpell(l.name()) || (l.flags() & (1 | 32 | 256)) != 32) return 0;
    int found = 0;
    for (Replica r : copyRows.copies.values()) {
      int h = r.birth.parent();
      Entity u = input.entity(h);
      if (!VS_SHADOW.equals(r.skill) || !awake(u)) continue;
      int ability = handle(input.findButton(u, l.name()));
      if (!good(ability)) continue;
      boolean nativeCast = false;
      for (Launch m : launchData.launches)
        if (m.source() == h && m.ability() == ability) nativeCast = true;
      for (Linear m : launchData.starts)
        if (m.source() == h
            && VS_WAVE.equals(l.name())
            && VS_WAVE.equals(rules.linear(m.resource()))) nativeCast = true;
      VengePosition old = vsPrevious.get(h), other = vsPrevious.get(victim);
      if (VS_SWAP.equals(l.name())
          && old != null
          && other != null
          && vsExchange(old.point, other.point, position(u), position(input.entity(victim))))
        nativeCast = true;
      if (!nativeCast) continue;
      if (found != 0 && found != h) return 0;
      found = h;
    }
    return found;
  }

  private boolean vsMissileStun(Modifier m, int tick) throws IOException {
    if (vsSlot < 0
        || m.isAura()
        || m.duration() <= 0
        || !("modifier_stunned".equals(m.name()) || ("modifier_" + VS_MISSILE).equals(m.name()))
        || !VS_MISSILE.equals(input.spell(input.entity(m.ability())))
        || !rules.enabled(VS_MISSILE)) return false;
    int target = input.slot(m.parent()), actor = input.slot(m.caster());
    if (target < 0 || (!vsBody(actor) && vsCopy(m.caster()) == null)) return false;
    timedLink(m, target, vsSlot, VS_MISSILE, tick);
    return true;
  }

  private void queueVengeSwap(Cast c, int j) {
    if (j < 0
        || !rules.enabled(c.key())
        || c.source() == c.target()
        || !good(c.ability())
        || (c.flags() & (1 | 128 | 256)) != 0
        || !vsBody(c.slot()) && vsCopy(c.source()) == null) return;
    VengePosition a = vsPrevious.get(c.source()), b = vsPrevious.get(c.target());
    if (a != null && b != null && a.point.distance(b.point) >= 24)
      vsSwaps.add(new VengeSwap(c, j, a, b));
  }

  private void updateVengeSwaps(int tick) throws IOException {
    if (vsSlot < 0) return;
    for (var it = vsSwaps.iterator(); it.hasNext(); ) {
      VengeSwap s = it.next();
      Cast c = s.cast;
      if (tick - c.tick() > 2
          || input.now - c.time() > 100
          || input.slot(c.target()) != s.target
          || !vsBody(c.slot()) && vsCopy(c.source()) == null) {
        it.remove();
        continue;
      }
      Entity src = input.entity(c.source()), dest = input.entity(c.target());
      Point a = position(src), b = position(dest);
      if (!vsExchange(s.source.point, s.dest.point, a, b)) continue;
      int at = Math.max(input.now, c.time()),
          vis = s.source.mask & s.dest.mask & input.mask(src) & input.mask(dest);
      journal.add(
          journal.moves,
          at,
          at,
          c.id(),
          c.slot(),
          x(s.source.point),
          y(s.source.point),
          x(a),
          y(a),
          vis,
          c.source());
      journal.add(
          journal.moves,
          at,
          at,
          c.id(),
          s.target,
          x(s.dest.point),
          y(s.dest.point),
          x(b),
          y(b),
          vis,
          c.target());
      if (c.slot() >= 0) actors.instantCuts.add(c.slot());
      actors.instantCuts.add(s.target);
      it.remove();
    }
    vsPrevious.clear();
    for (int j = 0; j < game.count(); j++) rememberVenge(game.hero(j));
    for (Replica r : copyRows.copies.values())
      if (VS_SHADOW.equals(r.skill)) rememberVenge(input.entity(r.birth.parent()));
  }

  private void rememberVenge(Entity e) {
    if (!awake(e) || integer(n(e, "m_iHealth"), 0) <= 0) return;
    Point p = position(e);
    if (p != null) vsPrevious.put(handle(e), new VengePosition(p, input.mask(e)));
  }

  private final Deque<Tracking> vsArrivals = new ArrayDeque<>();

  private boolean vengeBolt(Tracking r) {
    return r.castId >= 0
        && !r.launch.attack()
        && Objects.equals(journal.names.get(VS_MISSILE), r.name);
  }

  private Tracking vengePivot(Launch l, Point p) {
    Tracking result = null;
    for (Tracking r : travel.tracking.values()) {
      if (!vengeBolt(r)
          || r.launch.target() != l.source()
          || r.launch.source() == l.source()
          || r.launch.ability() != l.ability()
          || input.now - r.last > 100
          || r.pos.distance(p) > r.launch.speed() * .12) continue;
      Object[] c = journal.casts.get(r.castId);
      if ((int) c[5] != r.launch.source() || (int) c[6] != l.ability() || (int) c[7] != l.source())
        continue;
      if (result != null) return null;
      result = r;
    }
    for (Tracking r : vsArrivals) {
      if (r.launch.target() != l.source()
          || r.launch.source() == l.source()
          || r.launch.ability() != l.ability()
          || input.now - (int) r.emitted[1] > 100
          || r.pos.distance(p) > r.launch.speed() * .12) continue;
      Object[] c = journal.casts.get(r.castId);
      if ((int) c[5] != r.launch.source() || (int) c[6] != l.ability() || (int) c[7] != l.source())
        continue;
      if (result != null) return null;
      result = r;
    }
    return result;
  }

  private BattleActors.Origin withoutOrder(Log l, int source, Entity unit) {
    if (source == 0 && !l.realActor() && vsSlot >= 0 && vsSpell(l.name())) {
      int j = l.realTarget() ? input.slot(l.target()) : -1;
      source = vsSource(l, j >= 0 ? handle(game.hero(j)) : 0);
      unit = input.entity(source);
    }
    return new BattleActors.Origin(source, 0);
  }

  private void accepted(Cast c, Log l, Entity unit, int target, Point at) throws IOException {
    if (VS_SWAP.equals(c.key())) queueVengeSwap(c, target);
  }

  private void reset() {
    vsSlot = -1;
    vsBirths.clear();
    vsPrevious.clear();
    vsSwaps.clear();
    vsArrivals.clear();
  }

  private void beforeLogs(int t) throws IOException {
    if (t == game.startTick()) vsSlot = input.slot(VS);
  }

  private void afterLogs(int t, boolean synthetic) throws IOException {
    if (!synthetic && vsSlot >= 0) updateVengeSwaps(t);
  }

  private boolean consume(Modifier m, int tick, int j) throws IOException {
    return vsMissileStun(m, tick);
  }

  private void annotate(String k, CDOTAModifierBuffTableEntry entry) {
    if (vsSlot >= 0 && k.equals(VS_SHADOW_MOD) && entry.getCaster() == handle(game.hero(vsSlot)))
      vsBirths.put(
          entry.getParent(), new Birth(entry.getParent(), entry.getCaster(), entry.getSerialNum()));
  }

  private final Map<Integer, Birth> vsBirths = new LinkedHashMap<>();

  private void begin(int tick) throws IOException {
    // The special Scepter modifier is authoritative for Venge; an
    // accompanying generic modifier_illusion must not replace its serial.
    copyRows.births.putAll(vsBirths);
    vsBirths.clear();
  }

  private boolean original(Birth b, Entity unit) throws IOException {
    if (vsSlot >= 0
        && name(unit).equals(VS_UNIT)
        && input.ownerSlot(unit) == vsSlot
        && !awake(game.hero(vsSlot))
        && rules.enabled(VS_SHADOW)) {
      Modifier source = null;
      for (Modifier m : tablesIn.pendingMods)
        if (m.parent() == b.parent()
            && m.serial() == b.serial()
            && m.name().equals(VS_SHADOW_MOD)) {
          source = m;
          break;
        }
      if (source != null
          && source.caster() == handle(game.hero(vsSlot))
          && VS_SHADOW.equals(input.spell(input.entity(source.ability())))) {
        Replica old = copyRows.copies.get(b.parent());
        if (old != null && old.birth.serial() == b.serial()) return true;
        if (old != null) old.close(input.now);
        Replica r = new Shadow(b, vsSlot, vsSlot, unit, VS_SHADOW, input.now);
        copyRows.copies.put(b.parent(), r);
        r.sample(unit, input.now);
        return true;
      }
    }
    return false;
  }

  private final class Shadow extends Replica {
    final List<Integer> track = new ArrayList<>();
    Point last;
    private int stamp = -1;

    Shadow(Birth b, int model, int owner, Entity e, String skill, int start) {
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
          || awake(game.hero(owner))) {
        close(input.now);
        return true;
      }
      sample(unit, input.now);
      return false;
    }
  }

  private void beforeUpdate() throws IOException {
    while (!vsArrivals.isEmpty() && input.now - (int) vsArrivals.peekFirst().emitted[1] > 100)
      vsArrivals.removeFirst();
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
    Tracking vengePivot = VS_MISSILE.equals(k) && rules.enabled(k) ? vengePivot(l, p) : null;
    if (vengePivot != null) {
      c =
          castIndex.recent.stream()
              .filter(r -> r.id() == vengePivot.castId)
              .findFirst()
              .orElse(null);
      if (c != null) actor = c.slot();
    } else if (!l.attack()) {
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
    if (vengePivot != null && c != null) {
      travel.tracking.remove(vengePivot.launch.id(), vengePivot);
      vengePivot.nativeArrival(p, input.mask(source));
      vsArrivals.remove(vengePivot);
    }
  }

  private final class Flight extends Tracking {
    Flight(Launch m, Point p, int j, int k, int cast, int id, int vis) throws IOException {
      this(m, p, j, k, cast, id, vis, HeroVengefulspiritEvents.this.input.now);
    }

    Flight(Launch m, Point p, int j, int k, int cast, int id, int vis, int at) throws IOException {
      super(game.profile, "vengefulspirit", journal, m, p, j, k, cast, id, vis, at);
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
      if (reason == 1 && vengeBolt(this) && vsArrivals.size() < 64) vsArrivals.addLast(this);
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
    intervals.register("vengefulspirit", m);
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

  private static boolean absent(Entity e) {
    Number state = n(e, "m_nUnitState64");
    return state != null && (state.longValue() & (1L << 33)) != 0;
  }
}
