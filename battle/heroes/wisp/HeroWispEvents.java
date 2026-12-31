package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleLinkIndex.Connection;
import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;

/** Match-local evidence and event handlers for wisp. */
final class HeroWispEvents {
  private final BattleCycle cycle;
  private final BattleObjectEvents objects;
  private boolean selected;
  private BattleSignal.Subscription links;
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattlePositions actors;
  private final BattleCastIndex castIndex;
  private final BattleStatusInput tablesIn;
  private final BattleLaunchInput launchData;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleParticles effects;
  private final BattleMarkers markers;
  private final BattleLinkIndex beams;

  static void install(BattleRegistry registry) {
    new HeroWispEvents(registry);
  }

  private HeroWispEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    actors = registry.require(BattlePositions.class);
    castIndex = registry.require(BattleCastIndex.class);
    tablesIn = registry.require(BattleStatusInput.class);
    launchData = registry.require(BattleLaunchInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    effects = registry.require(BattleParticles.class);
    markers = registry.require(BattleMarkers.class);
    beams = registry.require(BattleLinkIndex.class);
    registry.require(BattleEntityEvents.class).created.on("wisp", this::created);
    registry.require(BattleEntityEvents.class).deleted.on("wisp", this::deleted);
    registry.require(BattleEntityEvents.class).updated.on("wisp", this::ioSpiritMoved);
    cycle = registry.require(BattleCycle.class);
    objects = registry.require(BattleObjectEvents.class);
    cycle.reset.on("wisp", 0, this::reset);
    cycle.selected.on("wisp", this::select);
    registry.require(BattleReleases.class).accepted.on("wisp", this::cast);
    registry.require(BattleCompletion.class).unitRows.on("wisp", 50, this::unitRows);
    registry.require(BattleCompletion.class).targetRows.on("wisp", 20, this::targetRows);
    registry.require(BattleLinkEvents.class).observed.on("wisp", this::observed);
  }

  // The engine also emits spirit entities without an Io player. Keep their raw
  // handles, but the orbit and overcharge recordings explicitly require native Io.
  private void select() {
    if (selected) return;
    selected = true;
    cycle.beforePositions.on("wisp", 30, this::beforePositions);
    watchLinks();
  }

  private void watchLinks() {
    if (links == null) links = objects.afterLinks.subscribe("wisp", 10, this::afterLinks);
  }

  private void cast(Cast c, Log log, Entity unit, int target, Point at) {
    // A copied Relocate needs its independent lifetime even without a native Io.
    if (RELOCATE.equals(c.key())) watchLinks();
  }

  private static final String IO_SPIRITS = "wisp_spirits", IO_SPIRIT_UNIT = "CDOTA_Wisp_Spirit";

  private record IoSpiritRadius(int time, int radius) {}

  private final Set<Integer> ioSpiritUnits = new HashSet<>(), ioSpiritChanged = new HashSet<>();
  private final Map<Integer, IoSpiritRadius> ioSpiritRadius = new HashMap<>();

  private void ioSpiritMoved(Entity e, FieldPath[] fields, int count) {
    if (!game.active() || !rules.enabled(IO_SPIRITS)) return;
    for (int i = 0; i < count; i++) {
      String name = e.getNameForFieldPath(fields[i]);
      if (name == null) continue;
      if (name.endsWith(".m_vecX")
          || name.endsWith(".m_vecY")
          || name.endsWith(".m_cellX")
          || name.endsWith(".m_cellY")
          || name.equals("m_fEffects")) {
        ioSpiritChanged.add(e.getHandle());
        return;
      }
    }
  }

  private final List<Object[]> ioSpiritRows = new ArrayList<>();
  private final IoOrbit[] ioOrbits = new IoOrbit[10];

  private static final class IoOrbit {
    final int start, owner, form;
    final List<Integer> track = new ArrayList<>();

    IoOrbit(int start, int owner, int form) {
      this.start = start;
      this.owner = owner;
      this.form = form;
    }
  }

  private void endIoOrbit(int j, int end) throws IOException {
    IoOrbit orbit = ioOrbits[j];
    if (orbit == null) return;
    ioOrbits[j] = null;
    if (end > orbit.start && !orbit.track.isEmpty()) {
      trimAfter(orbit.track, 3, end - 1);
      if (!orbit.track.isEmpty())
        journal.add(ioSpiritRows, orbit.start, end, j, orbit.owner, orbit.form, orbit.track);
    }
  }

  private static boolean activeIoSpirit(Entity e) {
    if (e == null) return false;
    int fx = integer(n(e, "m_fEffects"), -1);
    return fx >= 0 && (fx & 32) == 0 && integer(n(e, "m_lifeState"), -1) == 0;
  }

  private void sampleIoSpirits() throws IOException {
    if (!rules.enabled(IO_SPIRITS)) return;
    if (ioSpiritUnits.isEmpty()) {
      for (int j = 0; j < ioOrbits.length; j++) if (ioOrbits[j] != null) endIoOrbit(j, input.now);
      return;
    }
    for (int j = 0; j < 10; j++) {
      Entity owner = game.hero(j);
      int h = handle(owner);
      if (!"wisp".equals(game.heroName(j)) || !good(h)) continue;
      Point center = position(owner);
      int form = game.hasUpgrade(h, true) ? 1 : 0;
      int team = integer(n(owner, "m_iTeamNum"), 0), enemy = team == 2 ? 10 : team == 3 ? 5 : 0;
      int visible = (input.mask(owner) & enemy) == enemy ? enemy : 0;
      int[] radii = new int[8], exposed = new int[8];
      int count = 0, enemyCount = 0;
      if (center != null && integer(n(owner, "m_iHealth"), 0) > 0)
        for (int id : ioSpiritUnits) {
          if (tablesIn.deleted.contains(id)) continue;
          Entity e = input.entity(id);
          if (handle(game.reference(e, "m_hOwnerEntity")) != h) continue;
          if (!activeIoSpirit(e)) {
            ioSpiritRadius.remove(id);
            continue;
          }
          if (ioSpiritChanged.contains(id)) {
            Point point = position(e);
            if (point != null)
              ioSpiritRadius.put(
                  id, new IoSpiritRadius(input.now, Math.round(center.distance(point))));
            else ioSpiritRadius.remove(id);
          }
          IoSpiritRadius current = ioSpiritRadius.get(id);
          // The engine can leave an exploded spirit's last position and
          // model enabled until the pool resets. Live sprites continue
          // sending XY at 15Hz, even when Io or the radius is stationary.
          // Radius is measured only from same-packet hero/spirit coords.
          if (current == null || input.now - current.time > 100) continue;
          int radius = current.radius;
          if (radius < 150 || radius > 750 || count >= radii.length) continue;
          radii[count++] = radius;
          if (visible != 0 && (input.mask(e) & enemy) == enemy) exposed[enemyCount++] = radius;
        }
      IoOrbit orbit = ioOrbits[j];
      if (orbit != null && (count == 0 || orbit.owner != h || orbit.form != form)) {
        endIoOrbit(j, input.now);
        orbit = null;
      }
      if (count == 0) continue;
      Arrays.sort(radii, 0, count);
      Arrays.sort(exposed, 0, enemyCount);
      int radius = radii[count / 2], seen = enemyCount == 0 ? 0 : exposed[enemyCount / 2];
      if (orbit == null) ioOrbits[j] = orbit = new IoOrbit(input.now, h, form);
      List<Integer> path = orbit.track;
      trimAfter(path, 3, input.now - 1);
      if (!path.isEmpty()
          && path.get(path.size() - 2) == radius
          && path.get(path.size() - 1) == seen) continue;
      journal.point();
      path.add(input.now);
      path.add(radius);
      path.add(seen);
    }
    ioSpiritChanged.clear();
  }

  private static final String IO_OVERCHARGE = "wisp_overcharge",
      IO_OVERCHARGE_MOD = "modifier_wisp_overcharge";
  private final Map<Integer, Modifier> ioOvercharge = new LinkedHashMap<>();
  private final List<Object[]> ioTethers = new ArrayList<>();

  private boolean ioTether(Cast c) {
    return "wisp_tether".equals(c.key()) && c.slot() >= 0 && "wisp".equals(game.heroName(c.slot()));
  }

  private void updateIoTethers() throws IOException {
    if (ioOvercharge.isEmpty() && beams.connecting.isEmpty() && tablesIn.pendingMods.isEmpty())
      return;
    for (int ended : tablesIn.endedMods) ioOvercharge.remove(ended);
    for (Modifier m : tablesIn.pendingMods) {
      if (!IO_OVERCHARGE_MOD.equals(m.name())
          || m.parent() == m.caster()
          || tablesIn.endedMods.contains(m.serial())
          || !rules.enabled(IO_OVERCHARGE)) continue;
      int caster = input.slot(m.caster());
      if (caster >= 0
          && "wisp".equals(game.heroName(caster))
          && IO_OVERCHARGE.equals(input.spell(input.entity(m.ability()))))
        ioOvercharge.put(m.serial(), m);
    }
    for (Connection s : beams.connecting.values())
      if (s.target != 0 && ioTether(s.cast)) {
        if (endedUnit(s.cast.source()) || endedUnit(s.target)) {
          s.close(input.now, false);
          continue;
        }
        boolean active = false;
        for (Modifier m : ioOvercharge.values())
          if (m.caster() == s.cast.source() && m.parent() == s.target) {
            active = true;
            break;
          }
        ((Tether) s).sampleIo(active);
      }
  }

  private static final String RELOCATE = "wisp_relocate",
      RELOCATE_PREP = "modifier_teleporting",
      RELOCATE_AWAY = "modifier_wisp_relocate_return",
      RELOCATE_DEST = "modifier_wisp_relocate_thinker",
      RELOCATE_JUMP = "wisp_relocate_teleport_out";
  // 7.42 Relocate's return timer starts only after an observed departure.
  // Do not use the actual removal time to predict death or interruption.
  private static final int RELOCATE_RETURN = 12000;
  private final Map<Integer, Relocation> relocating = new LinkedHashMap<>();
  private final List<Object[]> relocateRows = new ArrayList<>();

  private final class Relocation {
    final Cast cast;
    final int prep, started, normal, tick, sourceMask;
    final Point origin, destination;
    int away = -1, awaySerial, awayTick, awayMask;
    Point departure, arrival;

    Relocation(Cast c, Modifier m, int tick, Point destination) {
      cast = c;
      prep = m.serial();
      started = Math.max(input.now, c.time());
      normal = m.duration();
      this.tick = tick;
      this.destination = destination;
      origin = position(input.entity(c.source()));
      sourceMask = input.mask(input.entity(c.source()));
    }

    void phase(
        int from,
        int end,
        int kind,
        Point a,
        Point b,
        int time,
        int length,
        int visibility,
        int target,
        int targetMask,
        Point pa,
        Point pb)
        throws IOException {
      if (end <= from || a == null) return;
      journal.add(
          relocateRows,
          from,
          end,
          cast.id(),
          kind,
          cast.slot(),
          target,
          x(a),
          y(a),
          x(b),
          y(b),
          visibility,
          targetMask,
          length,
          time,
          x(pa),
          y(pa),
          x(pb),
          y(pb));
    }

    void stop(int end) throws IOException {
      if (away < 0)
        phase(started, end, 0, origin, destination, tick, normal, sourceMask, -1, 0, null, null);
      else
        phase(
            away,
            end,
            2,
            departure,
            arrival,
            awayTick,
            RELOCATE_RETURN,
            awayMask,
            -1,
            0,
            null,
            null);
    }
  }

  private static boolean relocateSelf(Modifier m, Cast c) {
    return !m.isAura()
        && m.parent() == c.source()
        && m.caster() == c.source()
        && m.ability() == c.ability();
  }

  private Point relocateDestination(Cast c) {
    // Position comes from the same ability's destination thinker, not
    // spectator orders (including double tap or a queued order).
    Point destination = null;
    for (Modifier m : tablesIn.pendingMods) {
      if (!m.name().equals(RELOCATE_DEST)
          || m.caster() != c.source()
          || m.ability() != c.ability()
          || m.isAura()
          || tablesIn.endedMods.contains(m.serial())) continue;
      Entity thinker = input.entity(m.parent());
      if (!"npc_dota_thinker".equals(game.unitName(thinker))) continue;
      Point point = position(thinker);
      if (destination != null || point == null) return null;
      destination = point;
    }
    if (destination != null)
      for (Particle p : effects.particles.values()) {
        if (p.age == 0
            && p.caster == c.source()
            && p.name.equals("wisp_relocate_marker_endpoint")
            && p.origin != null
            && destination.distance(p.origin) > 2) return null;
      }
    return destination;
  }

  private boolean relocateEffect(int caster, int subject) {
    int found = 0;
    for (Particle p : effects.particles.values()) {
      if (p.age != 0 || !p.name.equals(RELOCATE_JUMP) || p.caster != caster || p.owner != subject)
        continue;
      if (++found > 1) return false;
    }
    return found == 1;
  }

  private Point relocateMarker(int caster, Point before) {
    if (before == null) return null;
    Point marker = null;
    for (Particle p : effects.particles.values()) {
      if (p.age != 0
          || !p.name.equals("wisp_relocate_marker")
          || p.caster != caster
          || p.origin == null
          || p.origin.distance(before) > 120) continue;
      if (marker != null) return null;
      marker = p.origin;
    }
    return marker;
  }

  private void relocateLeg(Relocation leg, boolean outbound, int tick, Point after)
      throws IOException {
    Cast c = leg.cast;
    Point before = actors.previous[c.slot()];
    Entity caster = input.entity(c.source());
    if (before == null || after == null || !relocateEffect(c.source(), c.source())) return;
    Point marker = outbound ? relocateMarker(c.source(), before) : null;
    if (marker != null) before = marker;
    int target = -1, targetMask = 0;
    Point pa = null, pb = null;
    for (Connection s : beams.connecting.values()) {
      if (!"wisp_tether".equals(s.cast.key())
          || s.cast.source() != c.source()
          || s.targetSlot < 0
          || s.targetSlot == c.slot()
          || !relocateEffect(c.source(), s.target)) continue;
      Entity ally = input.entity(s.target);
      if (!awake(ally)
          || input.slot(s.target) != s.targetSlot
          || integer(n(ally, "m_iTeamNum"), 0) != integer(n(caster, "m_iTeamNum"), -1)) continue;
      Point prior = actors.previous[s.targetSlot], next = position(ally);
      // The recipient's own full-handle arrival effect and tether
      // both have to agree with a position discontinuity this tick.
      // A nearby ally's own TP scroll has neither Relocate arrival proof.
      if (prior == null
          || next == null
          || prior.distance(next) < 24
          || prior.distance(before) > 1300
          || next.distance(after) > 240) continue;
      if (target >= 0) {
        target = -1;
        targetMask = 0;
        pa = null;
        pb = null;
        break;
      }
      target = s.targetSlot;
      targetMask = input.mask(ally);
      pa = prior;
      pb = next;
    }
    if (outbound) {
      leg.departure = before;
      leg.arrival = after;
      leg.awayMask = input.mask(caster);
    }
    if (before.distance(after) >= 2) {
      leg.phase(
          input.now,
          input.now + 1,
          outbound ? 1 : 3,
          before,
          after,
          tick,
          0,
          input.mask(caster),
          target,
          targetMask,
          pa,
          pb);
      actors.paths[c.slot()].at(input.now, after, input.mask(caster), true);
      if (target >= 0) actors.paths[target].at(input.now, pb, targetMask, true);
    }
  }

  private void updateRelocates(int tick) throws IOException {
    if (!rules.enabled(RELOCATE)) return;
    for (var it = relocating.values().iterator(); it.hasNext(); ) {
      Relocation leg = it.next();
      Cast c = leg.cast;
      Entity caster = input.entity(c.source());
      if (input.slot(c.source()) != c.slot()
          || !awake(caster)
          || tablesIn.deleted.contains(c.source())) {
        leg.stop(input.now);
        it.remove();
        continue;
      }
      if (leg.away >= 0) {
        if (tablesIn.endedMods.contains(leg.awaySerial)) {
          // Death, reset, or expiry alone cannot produce an arrow.
          relocateLeg(leg, false, tick, position(caster));
          leg.stop(input.now);
          it.remove();
        }
        continue;
      }
      if (!tablesIn.endedMods.contains(leg.prep)) continue;
      leg.stop(input.now);
      Modifier returned = null;
      for (Modifier m : tablesIn.pendingMods) {
        if (!m.name().equals(RELOCATE_AWAY)
            || !relocateSelf(m, c)
            || tablesIn.endedMods.contains(m.serial())) continue;
        if (returned != null) {
          returned = null;
          break;
        }
        returned = m;
      }
      if (returned == null || !relocateEffect(c.source(), c.source())) {
        it.remove();
        continue;
      }
      leg.away = input.now;
      leg.awaySerial = returned.serial();
      leg.awayTick = tick;
      relocateLeg(leg, true, tick, position(caster));
    }
    for (Modifier m : tablesIn.pendingMods) {
      if (!m.name().equals(RELOCATE_PREP)
          || m.duration() <= 0
          || m.duration() > 10000
          || tablesIn.endedMods.contains(m.serial())) continue;
      Cast c = castIndex.byAbility.get(m.ability());
      if (c == null
          || !RELOCATE.equals(c.key())
          || c.slot() < 0
          || c.tick() != tick
          || !relocateSelf(m, c)
          || !awake(input.entity(c.source()))
          || relocating.containsKey(c.source())) continue;
      relocating.put(c.source(), new Relocation(c, m, tick, relocateDestination(c)));
    }
  }

  private void created(String type, Entity e) {
    if (IO_SPIRIT_UNIT.equals(type)) {
      ioSpiritUnits.add(e.getHandle());
      ioSpiritChanged.add(e.getHandle());
    }
  }

  private void deleted(Entity e) {
    if (IO_SPIRIT_UNIT.equals(name(e))) {
      ioSpiritUnits.remove(e.getHandle());
      ioSpiritChanged.remove(e.getHandle());
      ioSpiritRadius.remove(e.getHandle());
    }
  }

  private void reset() {
    relocating.clear();
    ioOvercharge.clear();
  }

  private void beforePositions(boolean synthetic) throws IOException {
    sampleIoSpirits();
  }

  private void afterLinks(int tick) throws IOException {
    if (selected) updateIoTethers();
    updateRelocates(tick);
    if (!selected && relocating.isEmpty()) {
      links.cancel();
      links = null;
    }
  }

  private void unitRows(Map<String, Object> out) throws IOException {
    for (int j = 0; j < 10; j++) endIoOrbit(j, input.now + 1);
    if (!ioSpiritRows.isEmpty()) out.put("ioSpirits", ioSpiritRows);
    for (Relocation leg : relocating.values()) leg.stop(input.now + 1);
    if (!relocateRows.isEmpty()) out.put("relocates", relocateRows);
  }

  private void targetRows(Map<String, Object> out) throws IOException {
    if (!ioTethers.isEmpty()) out.put("ioTethers", ioTethers);
  }

  private final class Tether extends Connection {
    int boostStart = -1, targetKind;
    List<Integer> boosts, ioPositions;

    Tether(Cast cast, int serial) {
      super(cast, serial);
    }

    public void truncate() throws IOException {
      close(input.now + 1, true);
    }

    @Override
    void close(int end, boolean clipped) throws IOException {
      if (target != 0 && end > started) {
        journal.add(
            beams.connections,
            started,
            end,
            cast.id(),
            target,
            targetSlot,
            serial,
            recipient,
            tick,
            marker,
            clipped ? 1 : 0);
        ioBoost(false, end);
        if (boosts != null || ioPositions != null) {
          if (ioPositions != null && ioPositions.get(ioPositions.size() - 4) >= end)
            ioPositions.subList(ioPositions.size() - 4, ioPositions.size()).clear();
          if (boosts != null || !ioPositions.isEmpty())
            journal.add(
                ioTethers,
                started,
                end,
                cast.id(),
                target,
                targetKind,
                boosts == null ? List.of() : boosts,
                ioPositions == null ? List.of() : ioPositions);
        }
      }
      boostStart = -1;
      boosts = null;
      ioPositions = null;
      targetKind = 0;
      target = 0;
    }

    void attach(int t, int handle, int status) throws IOException {
      // A new target can arrive a packet before the previous one's
      // modifier is removed. Retire the old leg at the switch.
      close(input.now, false);
      target = handle;
      recipient = status;
      tick = t;
      targetSlot = input.slot(handle);
      started = Math.max(input.now, cast.time());
      marker = 0;
    }

    void ioBoost(boolean active, int t) {
      if (active && boostStart < 0) boostStart = t;
      else if (!active && boostStart >= 0) {
        if (t > boostStart) {
          if (boosts == null) boosts = new ArrayList<>();
          boosts.add(boostStart);
          boosts.add(t);
        }
        boostStart = -1;
      }
    }

    void sampleIo(boolean active) {
      if (input.now < started) return;
      ioBoost(active, input.now);
      if (targetSlot >= 0) return;
      Entity e = input.entity(target);
      Point v = position(e);
      if (v == null) return;
      int team = integer(n(e, "m_iTeamNum"), 0);
      int kind = BattleCreeps.kind(name(e), game.unitName(e), team, false);
      targetKind = kind < 0 ? 0 : kind < 4 ? 1 : 2;
      // Keep the exact handle even when several clones share a name.
      // The cast side cannot see an enemy-only unit through this track.
      int mask = input.mask(e);
      if (team == integer(n(input.entity(cast.source()), "m_iTeamNum"), 0)
          && (team == 2 || team == 3)) mask |= team == 2 ? 5 : 10;
      int x = v.ix(), y = v.iy(), i = ioPositions == null ? 0 : ioPositions.size();
      if (i > 0) {
        int dt = input.now - ioPositions.get(i - 4), oldMask = ioPositions.get(i - 1);
        if (dt < 0
            || dt > 0
                && oldMask == mask
                && (dt < 90 || ioPositions.get(i - 3) == x && ioPositions.get(i - 2) == y)) return;
        if (dt == 0) ioPositions.subList(i - 4, i).clear();
      }
      if (ioPositions == null) ioPositions = new ArrayList<>();
      ioPositions.add(input.now);
      ioPositions.add(x);
      ioPositions.add(y);
      ioPositions.add(mask);
    }

    boolean matches(Launch l) {
      if (l.attack()
          || l.source() != 0
          || l.ability() != 0
          || !l.resource().isEmpty()
          || l.origin() == null
          || l.id() <= 0
          || l.target() == cast.source()
          || target != 0 && target != l.target()) return false;
      if (target == 0 || cast.key().equals("wisp_tether") && l.speed() != 1000) return false;
      Point p = position(input.entity(cast.source()));
      return p != null && p.distance(l.origin()) <= 64;
    }

    boolean retire() throws IOException {
      if (tablesIn.endedMods.contains(serial) || tablesIn.deleted.contains(cast.source())) {
        close(input.now, false);
        return true;
      } else if (target != 0
          && (tablesIn.endedMods.contains(recipient) || tablesIn.deleted.contains(target))) {
        close(input.now, false);
      }

      return false;
    }

    void inspect(Modifier m, int tick) throws IOException {
      if (m.caster() != cast.source()
          || m.caster() == m.parent()
          || tablesIn.endedMods.contains(m.serial())
          || !BattleRules.connectionTarget(cast.key(), m.name())) return;
      attach(tick, m.parent(), m.serial());
    }

    void launches(int tick) throws IOException {
      if (this.tick != tick) return;
      Launch found = null;
      for (Launch l : launchData.launches)
        if (matches(l)) {
          if (found != null) {
            found = null;
            break;
          }
          found = l;
        }
      if (found == null) return;
      boolean shared = false;
      for (Connection other : beams.connecting.values())
        if (other != this
            && (other.cast.tick() == tick || other.tick == tick)
            && other.matches(found)) {
          shared = true;
          break;
        }
      if (shared) return;
      marker = found.id();
      beams.movementMarkers.add(found);
    }
  }

  private void observed(Modifier m, int tick, String key) throws IOException {
    if (m.caster() != m.parent() || tablesIn.endedMods.contains(m.serial())) return;
    if (key == null || !rules.enabled(key)) return;
    Cast c = castIndex.byAbility.get(m.ability());
    if (c == null
        || !c.key().equals(key)
        || c.slot() < 0
        || c.source() != m.caster()
        || c.tick() != tick) return;
    Connection old = beams.connecting.put(c.ability(), new Tether(c, m.serial()));
    if (old != null) old.close(input.now, false);
  }

  private boolean endedUnit(int h) {
    return tablesIn.deleted.contains(h) || integer(n(input.entity(h), "m_iHealth"), 0) <= 0;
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
