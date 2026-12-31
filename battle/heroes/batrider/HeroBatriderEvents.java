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

/** Match-local evidence and event handlers for batrider. */
final class HeroBatriderEvents {
  private static final int ORDER_TICKS = 90;
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattlePositions actors;
  private final BattleCommands commands;
  private final BattleCastIndex castIndex;
  private final BattleStatusInput tablesIn;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleParticles effects;
  private final BattleRegions areaRows;
  private final BattleIntervals intervals;
  private final BattleMarkers markers;
  private final BattleFlightIndex travel;
  private final BattleMotionIndex forceIndex;
  private final BattleAttributes traits;
  private final BattleParticleEvents particlesIn;

  static void install(BattleRegistry registry) {
    new HeroBatriderEvents(registry);
  }

  private HeroBatriderEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    actors = registry.require(BattlePositions.class);
    commands = registry.require(BattleCommands.class);
    castIndex = registry.require(BattleCastIndex.class);
    tablesIn = registry.require(BattleStatusInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    effects = registry.require(BattleParticles.class);
    areaRows = registry.require(BattleRegions.class);
    intervals = registry.require(BattleIntervals.class);
    markers = registry.require(BattleMarkers.class);
    travel = registry.require(BattleFlightIndex.class);
    forceIndex = registry.require(BattleMotionIndex.class);
    traits = registry.require(BattleAttributes.class);
    particlesIn = registry.require(BattleParticleEvents.class);
    registry.require(BattleCycle.class).reset.on("batrider", 0, this::reset);
    registry.require(BattleObjectEvents.class).endSerial.on("batrider", 10, this::endSerial);
    registry.require(BattleObjectEvents.class).beforeStates.on("batrider", 80, this::beforeStates);
    registry.require(BattleTableEvents.class).refresh.on("batrider", this::refresh);
    registry.require(BattleModifierEvents.class).consume.on("batrider", 360, this::consume);
    registry.require(BattleModifierEvents.class).move.on("batrider", this::move);
    registry.require(BattleControllerEvents.class).ended.on("batrider", this::ended);
    registry.require(BattleLinearEvents.class).resetPacket.on("batrider", 0, this::resetPacket);
    registry.require(BattleLinearEvents.class).open.on("batrider", this::open);
    registry.require(BattleLinearEvents.class).stop.on("batrider", this::stop);
    registry.require(BattleLinearEvents.class).clip.on("batrider", this::clip);
    registry.require(BattleParticleEvents.class).control.on("batrider", this::control);
    registry.require(BattleParticleEvents.class).pulse.on("batrider", this::pulse);
    registry.require(BattleParticleEvents.class).advance.on("batrider", this::advanceParticle);
  }

  private static final String NAPALM = "batrider_sticky_napalm",
      FLAMEBREAK = "batrider_flamebreak",
      FIREFLY = "batrider_firefly",
      LASSO = "batrider_flaming_lasso";
  // ActiveModifiers reuses the same serial on a refresh. A cap refresh
  // changes creation time even when the stack count stays the same.
  private final Map<Integer, CDOTAModifierBuffTableEntry> napalmChanges = new LinkedHashMap<>();
  private final Map<Integer, Float> napalmTimes = new HashMap<>();

  private void updateNapalm() throws IOException {
    for (CDOTAModifierBuffTableEntry e : napalmChanges.values()) {
      int serial = e.getSerialNum(), parent = e.getParent(), source = e.getCaster();
      int target = input.slot(parent), actor = input.slot(source);
      if (tablesIn.endedMods.contains(serial)
          || target < 0
          || actor < 0
          || actor == target
          || e.getAura()
          || !NAPALM.equals(input.spell(input.entity(e.getAbility())))) continue;
      int count = e.getStackCount();
      Object[] previous = intervals.heroEffects.get(serial);
      if (previous != null) {
        if (previous[13].equals(count)
            && Objects.equals(napalmTimes.get(serial), e.getCreationTime())) continue;
        previous[9] = input.now;
        intervals.heroEffects.remove(serial);
      }
      if (count <= 0) continue;
      napalmTimes.put(serial, e.getCreationTime());
      Object[] row =
          a(
              input.now,
              target,
              journal.key("modifier_" + NAPALM),
              actor,
              e.getAuraOwner(),
              serial,
              parent,
              source,
              journal.key(NAPALM),
              -1,
              millis(e.getDuration()),
              e.getAbility(),
              input.mask(input.entity(parent)),
              count);
      journal.add(journal.links, row);
      intervals.heroEffects.put(serial, row);
    }
    napalmChanges.clear();
  }

  private boolean batriderStatus(Modifier m, int target) throws IOException {
    boolean fly = ("modifier_" + FIREFLY).equals(m.name());
    if (target < 0 || m.isAura() || !fly && !("modifier_" + LASSO).equals(m.name())) return false;
    String skill = fly ? FIREFLY : LASSO;
    Cast c = castIndex.byAbility.get(m.ability());
    if (c == null
        || c.slot() < 0
        || Math.abs(input.now - c.time()) > 100
        || !skill.equals(c.key())
        || !rules.enabled(skill)
        || !skill.equals(input.spell(input.entity(m.ability())))) return false;
    int value = c.id();
    if (fly) {
      if (m.parent() != m.caster() || c.source() != m.caster() || m.duration() <= 0) return false;
      // CP1 is the radius of the fire path, not the debuff on a victim.
      value = 0;
      for (Particle p : effects.particles.values())
        if (p.age <= 1
            && FIREFLY.equals(p.name)
            && p.caster == m.caster()
            && p.binding == m.parent()
            && p.rx == p.ry
            && p.ry == p.rz
            && p.rx >= 100
            && p.rx <= 1500) value = Math.round(p.rx);
    } else if (c.source() == m.parent()
        || (c.source() != m.caster() && ((c.flags() & 2) == 0 || c.target() != m.caster())))
      return false;
    Object[] row =
        a(
            Math.max(input.now, c.time()),
            target,
            journal.key(m.name()),
            c.slot(),
            m.aura(),
            m.serial(),
            m.parent(),
            c.source(),
            journal.key(skill),
            -1,
            m.duration(),
            m.ability(),
            input.mask(input.entity(m.parent())) & input.mask(input.entity(c.source())),
            value);
    journal.add(journal.links, row);
    intervals.heroEffects.put(m.serial(), row);
    return true;
  }

  private record FlameLanding(Cast cast, Point point, int radius) {}

  private final List<Particle> flameStarts = new ArrayList<>();
  private final Map<Integer, FlameLanding> flameLandings = new HashMap<>();

  private void flameLanding(Linear l, Cast c) {
    // CP5 supplies the ground point. The launch distance includes
    // vertical travel, so an extrapolated 2D endpoint can overshoot it.
    for (Particle p : flameStarts)
      if (p.caster == l.source()
          && p.axis != null
          && p.origin != null
          && p.origin.near(l.origin())
          && Math.abs(p.rx - Math.hypot(l.vx(), l.vy())) < 1) {
        flameLandings.put(l.id(), new FlameLanding(c, p.axis, traits.radius(c)));
        return;
      }
  }

  private void flameImpact(FlameLanding f) throws IOException {
    int proof = BattleRules.INSTANT | BattleRules.PARTICLE | BattleRules.SPECIAL | BattleRules.SIZE;
    journal.add(
        journal.regions,
        input.now,
        input.now,
        f.cast.id(),
        0,
        f.point.x(),
        f.point.y(),
        f.radius,
        0,
        0,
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
        0,
        f.radius,
        input.now,
        input.now,
        f.cast.clickError(f.point));
  }

  private void reset() {
    napalmChanges.clear();
    napalmTimes.clear();
    flameLandings.clear();
    flameStarts.clear();
  }

  private void endSerial(int serial) {
    napalmTimes.remove(serial);
  }

  private void beforeStates(int tick) throws IOException {
    updateNapalm();
  }

  private boolean refresh(int id, String k, CDOTAModifierBuffTableEntry entry, Modifier old) {
    if (entry != null
        && ("modifier_" + NAPALM).equals(k)
        && rules.enabled(NAPALM)
        && entry.hasStackCount()) napalmChanges.put(entry.getSerialNum(), entry);
    return false;
  }

  private boolean consume(Modifier m, int tick, int j) throws IOException {
    if (batriderStatus(m, j)) return true;
    return false;
  }

  private void move(Modifier m, int tick, int j, Cast c) throws IOException {
    if (c.source() != m.caster() || m.isAura() || !rules.enabled(c.key())) return;
    boolean flame =
        FLAMEBREAK.equals(c.key())
            && c.source() != m.parent()
            && m.name().equals("modifier_flamebreak_knockback")
            && FLAMEBREAK.equals(input.spell(input.entity(m.ability())))
            && input.now >= c.time()
            && input.now - c.time() <= 1500;
    Point startPos = actors.previous[j];
    if ((flame) && startPos != null) {
      Point origin = startPos, requested = null;
      forceIndex.forced.put(
          m.serial(),
          new Motion(
              c, j, Math.max(input.now, c.time()), origin, input.mask(game.hero(j)), requested));
    }
  }

  private boolean ended(int serial, Motion m, int tick) throws IOException {
    boolean ended = tablesIn.endedMods.contains(serial);
    int end = input.now;
    if (!ended && input.now - m.start() < 6000) return false;
    Entity hero = game.hero(m.target());
    Point p = position(hero);
    if (p == null || m.from().distance(p) < 1 || !tablesIn.endedMods.contains(serial)) return true;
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

  private void resetPacket() {
    flameStarts.clear();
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
    flameLandings.remove(l.id());
    if (cast != null && FLAMEBREAK.equals(k) && cast.source() == l.source() && rules.enabled(k))
      flameLanding(l, cast);
    travel.linearSources.put(l.id(), "batrider");
    if (travel.linear.put(l.id(), line) != null) journal.note("linearReuse");
  }

  private void stop(int h, Object[] row) throws IOException {
    FlameLanding landing = flameLandings.remove(h);
    if (row != null && (int) row[0] <= input.now) {
      // A same-tick destroy still proves a launch. A zero length
      // interval must not invent visible travel or a hit.
      row[1] = input.now;
      journal.add(journal.flights, row);
      if (landing != null) flameImpact(landing);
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
      if (i == 5 && FLAMEBREAK.equals(p.name)) {
        p.axis = world(v.getX(), v.getY());
        flameStarts.add(p); // point-blank shots can be destroyed in this packet
      }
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

  private void pulse(Particle p, String skill) throws IOException {
    if (p.origin == null || good(p.binding)) return;
    if (p.rx <= 0) return;
    Cast cast = null;
    for (Iterator<Cast> it = castIndex.recent.descendingIterator(); it.hasNext(); ) {
      Cast c = it.next();
      if (input.now - c.time() > 3000
          || !c.key().equals(skill)
          || good(p.caster) && p.caster != c.source()
          || good(p.owner) && p.owner != c.source()) continue;
      if (!confirmedPoint(c, p.origin)) continue;
      if (cast != null) {
        journal.note("ambiguousFlash");
        return;
      }
      cast = c;
    }
    if (cast == null || !markers.flashes.add(cast.id())) return;
    p.used = true;
    // Rubick's temporary stacks can expire between launch and impact.
    int at = Math.max(cast.time(), input.now), base = traits.radius(cast);
    float measured = rules.candidate(skill, p.name, p.rx, p.ry, p.rz), expected = base;
    float size = rules.size(skill, p.name, base, p.rx, p.ry, p.rz);
    int proof = BattleRules.INSTANT | BattleRules.PARTICLE | BattleRules.SPECIAL;
    if (size > 0) proof |= BattleRules.SIZE;
    journal.add(
        journal.regions,
        at,
        at,
        cast.id(),
        0,
        p.origin.x(),
        p.origin.y(),
        size,
        0,
        0,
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
        measured,
        expected,
        input.now,
        input.now,
        cast.clickError(p.origin));
  }

  private void particleStart(int id, Particle p) throws IOException {
    String instant = rules.flash(p.name);
    if (instant != null) {
      particlesIn.pulse(instant, p, instant);
      return;
    }
    // Some auras attach to an entity without a separate CP0. Their
    // positions must not count as independent center measurements.
    boolean attached = p.origin == null && BattleRules.attached(p.name);
    if (attached) {
      Area parent = areaRows.active.get(p.owner);
      if (parent == null
          || !rules.enabled(parent.cast.key())
          || !rules.particle(p.name, parent.cast.key())) return;
      p.origin = parent.center;
    }
    if (p.origin == null) return;
    Area chosen = null;
    for (Area z : areaRows.active.values()) {
      Cast c = z.cast;
      if (attached && z.parent != p.owner) continue;
      if (!rules.particle(p.name, c.key())) continue;
      if (p.caster != c.source() && p.owner != z.parent && p.binding != z.parent) {
        // A few stationary effects carry no owner handle. Require
        // an unambiguous, co-located, newly created thinker of the
        // same ability. Never relax a conflicting explicit owner.
        if (good(p.caster)
            || good(p.binding)
            || good(p.owner)
            || Math.abs(input.now - z.from) > 100
            || (z.evidence & BattleRules.ENTITY) == 0) continue;
      }
      if (z.center != null ? !z.center.near(p.origin) : !confirmedPoint(c, p.origin)) continue;
      if (chosen != null) {
        journal.note("ambiguousParticle");
        return;
      }
      chosen = z;
    }
    if (chosen == null) {
      // No thinker. Only a CP0 matching one of the actual actor's
      // candidate points can supply a center. Never trust CP1 alone.
      if (p.rx <= 0 || !good(p.caster)) return;
      Cast candidate = null;
      for (Iterator<Cast> it = castIndex.recent.descendingIterator(); it.hasNext(); ) {
        Cast c = it.next();
        if (input.now - c.time() > 3000
            || c.source() != p.caster
            || !rules.particle(p.name, c.key())
            || !confirmedPoint(c, p.origin)) continue;
        int r = rules.size(c.key(), p.name, traits.radius(c), p.rx, p.ry, p.rz);
        if (r == 0) continue;
        if (candidate != null) {
          journal.note("ambiguousPoint");
          return;
        }
        candidate = c;
      }
      if (candidate != null) {
        // A late particle can miss the activation window while the
        // real thinker already occupies this point. Never draw both.
        for (Area z : areaRows.active.values())
          if (z.cast == candidate && z.center != null && z.center.near(p.origin)) {
            journal.note("duplicatePoint");
            return;
          }
        chosen =
            areaRows.begin(candidate, 0, 0, candidate.time(), 0, p.origin, BattleRules.PARTICLE);
        chosen.observed = Math.max(candidate.time(), input.now);
        areaRows.particleAreas.put(id, chosen);
      }
    }
    if (chosen == null) return;
    Area z = chosen;
    if (!attached
        && z.residual < 0
        && z.center != null
        && z.center.near(p.origin)
        && (z.evidence & BattleRules.ENTITY) != 0
        && ((z.evidence & BattleRules.PARTICLE) == 0 || (z.evidence & BattleRules.LAUNCH) != 0))
      z.residual = Math.round(z.center.distance(p.origin) * 1000);
    if (z.center == null) {
      z.center = p.origin;
      z.observed = Math.max(input.now, z.from);
    }
    z.evidence |= BattleRules.PARTICLE;
    int expected = traits.radius(z.cast);
    int r = rules.size(z.cast.key(), p.name, expected, p.rx, p.ry, p.rz);
    float measured = rules.candidate(z.cast.key(), p.name, p.rx, p.ry, p.rz);
    if (expected > 0 && measured > 0 && (z.measured == 0 || r > 0 && z.radius == 0)) {
      z.measured = measured;
      z.expected = expected;
    }
    if (r > 0) {
      if (r != z.cast.radius()) z.evidence |= BattleRules.SPECIAL;
      p.used = true;
      if (z.radius == 0) z.radiusAt = Math.max(z.from, input.now);
      z.radius = r;
      z.evidence |= BattleRules.SIZE;
      if (rules.enabled(z.cast.key())
          && BattleRules.impact(z.cast.key())
          && input.now - z.from > 100
          && !p.name.endsWith("_pre")) z.evidence |= BattleRules.TERMINAL;
    }
  }

  private boolean advanceParticle(int id, Particle p, int tick) throws IOException {
    if (effects.endedParticles.contains(id)) {
      return true;
    }
    if (p.dirty) particleStart(id, p);
    p.dirty = false;
    return p.used || ++p.age > 3;
  }

  private boolean confirmedPoint(Cast c, Point p) {
    if (p == null) return false;
    for (Order o : commands.orders)
      if (o.type() == 5
          && o.source() == c.source()
          && o.key().equals(c.key())
          && o.tick() <= c.tick()
          && c.tick() - o.tick() <= ORDER_TICKS
          && p.near(o.point())) return true;
    return false;
  }
}
