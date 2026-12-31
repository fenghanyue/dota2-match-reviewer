package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.wire.shared.demo.proto.DemoUserMessages.CUserMsg_ParticleManager;

/** Match-local evidence and event handlers for magnataur. */
final class HeroMagnataurEvents {
  private static final int ORDER_TICKS = 90;
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattlePositions actors;
  private final BattleCommands commands;
  private final BattleCastIndex castIndex;
  private final BattleStatusInput tablesIn;
  private final BattleLaunchInput launchData;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleParticles effects;
  private final BattleRegions areaRows;
  private final BattleIntervals intervals;
  private final BattleFlightIndex travel;
  private final BattleMotionIndex forceIndex;
  private final BattleAttributes traits;

  static void install(BattleRegistry registry) {
    new HeroMagnataurEvents(registry);
  }

  private HeroMagnataurEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    actors = registry.require(BattlePositions.class);
    commands = registry.require(BattleCommands.class);
    castIndex = registry.require(BattleCastIndex.class);
    tablesIn = registry.require(BattleStatusInput.class);
    launchData = registry.require(BattleLaunchInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    effects = registry.require(BattleParticles.class);
    areaRows = registry.require(BattleRegions.class);
    intervals = registry.require(BattleIntervals.class);
    travel = registry.require(BattleFlightIndex.class);
    forceIndex = registry.require(BattleMotionIndex.class);
    traits = registry.require(BattleAttributes.class);
    registry.require(BattleReleases.class).observe.on("magnataur", this::observe);
    registry
        .require(BattleLogEvents.class)
        .combat
        .on("magnataur", 0, this::combat, "modifier_add", "modifier_remove");
    registry.require(BattleModifierEvents.class).consume.on("magnataur", 110, this::consume);
    registry.require(BattleControllerEvents.class).displaced.on("magnataur", this::displaced);
    registry.require(BattleLinearEvents.class).open.on("magnataur", this::open);
    registry.require(BattleLinearEvents.class).stop.on("magnataur", this::stop);
    registry.require(BattleLinearEvents.class).clip.on("magnataur", this::clip);
    registry.require(BattleParticleEvents.class).control.on("magnataur", this::control);
    registry.require(BattleParticleEvents.class).advance.on("magnataur", this::advanceParticle);
    registry.require(BattleTableEvents.class).endAt.on("magnataur", this::endAt);
  }

  private static final String MAG_WAVE = "magnataur_shockwave",
      SKEWER = "magnataur_skewer",
      HORN = "magnataur_horn_toss",
      POLARITY = "magnataur_reverse_polarity";

  private boolean nativeMagnus(Cast c) {
    return c != null
        && c.slot() >= 0
        && (c.flags() & 33) == 0
        && good(c.ability())
        && c.slot() == input.slot(c.source())
        && "magnataur".equals(game.heroName(c.slot()))
        && rules.enabled(c.key());
  }

  // CP1 carries the radius during the wind-up. Only use the instance
  // attached to this caster and destroyed in the successful cast packet.
  private void polarity(Cast c, Entity unit) throws IOException {
    if (!nativeMagnus(c) || c.origin() == null) return;
    // A purge (e.g. Dark Pact) can finish in the same packet. In that
    // case there is a real pull but no surviving stun serial or timer.
    String stun = "modifier_" + POLARITY + "_stun";
    Set<Integer> pulled = new HashSet<>();
    for (Particle p : effects.particles.values()) {
      if (p.age != 0
          || !(POLARITY + "_pull").equals(p.name)
          || p.caster != c.source()
          || p.end == null) continue;
      int j = input.slot(p.owner);
      if (j < 0 || Objects.equals(game.team(j), game.team(c.slot())) || !pulled.add(j)) continue;
      int from = statusTime(c.tick(), j, c.slot(), stun, true, -1);
      if (from < 0 || from != statusTime(c.tick(), j, c.slot(), stun, false, -1)) continue;
      if (tablesIn.pendingMods.stream()
          .noneMatch(
              m ->
                  m.parent() == p.owner
                      && m.caster() == c.source()
                      && m.ability() == c.ability()
                      && stun.equals(m.name())
                      && !tablesIn.endedMods.contains(m.serial()))) instantPull(c, j, p.end, 0);
    }
    int radius = 430 + traits.areaBonus(c);
    int proof = BattleRules.ENTITY | BattleRules.SPECIAL | BattleRules.INSTANT;
    for (int id : effects.endedParticles) {
      Particle p = effects.particles.get(id);
      if (p == null
          || !POLARITY.equals(p.name)
          || p.caster != c.source()
          || p.chain != c.source()
          || p.ry != 0
          || p.rz != 0
          || !(p.rx > 0)) continue;
      if (p.rx != radius) return;
      proof |= BattleRules.PARTICLE | BattleRules.SIZE;
      break;
    }
    journal.add(
        journal.regions,
        c.time(),
        c.time(),
        c.id(),
        c.source(),
        c.origin().x(),
        c.origin().y(),
        radius,
        0,
        c.mask() & input.mask(unit),
        proof,
        c.time(),
        List.of(),
        List.of(),
        BattleRules.RING,
        c.time(),
        0);
  }

  // At the hand-off the entity may already be in front of Skewer.
  // The landing attachment still reports the previous controller's end.
  private Point magnusLanding(Cast c, int j) {
    if (j == c.slot() || !(HORN.equals(c.key()) || SKEWER.equals(c.key())) || !nativeMagnus(c))
      return null;
    int h = handle(game.hero(j));
    for (Modifier m : tablesIn.pendingMods)
      if (m.parent() == h
          && m.caster() == c.source()
          && "modifier_stunned".equals(m.name())
          && HORN.equals(input.spell(input.entity(m.ability())))
          && (!HORN.equals(c.key()) || c.ability() == m.ability())) {
        for (Particle p : effects.particles.values())
          if (p.age == 0 && (HORN + "_land").equals(p.name) && p.owner == h && p.victim == h)
            return p.end;
      }
    return null;
  }

  private boolean magnusWaveActive(Cast c) {
    for (Object[] line : travel.linear.values())
      if ((int) line[6] == c.id() && (int) line[7] == c.source()) return true;
    for (Linear l : launchData.starts)
      if (l.source() == c.source() && MAG_WAVE.equals(l.resource())) return true;
    return false;
  }

  private boolean magnusModifier(Modifier m, int tick) throws IOException {
    String skill =
        switch (m.name()) {
          case "modifier_magnataur_shockwave_pull" -> MAG_WAVE;
          case "modifier_magnataur_skewer_movement", "modifier_magnataur_skewer_impact" -> SKEWER;
          case "modifier_magnataur_horn_toss", "modifier_stunned" -> HORN;
          case "modifier_magnataur_reverse_polarity_stun" -> POLARITY;
          default -> null;
        };
    if (skill == null || m.isAura() || m.serial() <= 0) return false;
    Cast c = castIndex.byAbility.get(m.ability());
    int j = input.slot(m.parent());
    if (j < 0
        || !nativeMagnus(c)
        || c.source() != m.caster()
        || !skill.equals(c.key())
        || !skill.equals(input.spell(input.entity(m.ability())))) return false;
    boolean dash = m.name().endsWith("_movement");
    if (dash ? c.slot() != j : Objects.equals(game.team(j), game.team(c.slot()))) return false;
    if ("modifier_stunned".equals(m.name())) {
      if (m.duration() <= 0 || input.now - c.time() > 1200) return false;
      timedLink(m, j, c.slot(), skill, tick, c.id());
      return true;
    }
    if (MAG_WAVE.equals(skill)) {
      if (!magnusWaveActive(c)) return false;
    } else if (SKEWER.equals(skill) && !dash) {
      // The impact controller is distinct from both damage and slow.
      if (input.now - c.time() > 3000) return false;
    } else if (c.tick() != tick) return false;
    // Debuff immunity can leave an ActiveModifiers entry one update
    // after ADD and REMOVE in the same packet. Never tag the next step
    // as a pull or carry. Keep the serial and its true zero interval.
    if (MAG_WAVE.equals(skill) || SKEWER.equals(skill) && !dash) {
      int removed = statusTime(tick, j, c.slot(), m.name(), false, -1);
      if (removed >= 0 && removed == statusTime(tick, j, c.slot(), m.name(), true, -1)) {
        Object[] link = timedLink(m, j, c.slot(), skill, tick, c.id());
        link[9] = link[0];
        intervals.heroEffects.remove(m.serial(), link);
        intervals.remove(m.serial());
        return true;
      }
    }
    boolean instant = POLARITY.equals(skill);
    // A same-packet blink finishes before the new Skewer controller.
    Point origin =
        MAG_WAVE.equals(skill) || SKEWER.equals(skill) && actors.instantCuts.contains(j)
            ? position(game.hero(j))
            : null;
    if (instant || HORN.equals(skill))
      for (Particle p : effects.particles.values()) {
        if (p.age != 0 || p.owner != m.parent() || p.end == null) continue;
        if (instant
            ? (POLARITY + "_pull").equals(p.name) && p.caster == c.source()
            : (HORN + "_debuff").equals(p.name) && p.victim == m.parent()) {
          origin = p.end;
          break;
        }
      }
    displacement(m, c, j, tick, origin, instant);
    return true;
  }

  private void instantPull(Cast c, int j, Point origin, int serial) throws IOException {
    Entity hero = game.hero(j);
    if (!actors.previousHeroAlive[j] || actors.previousHeroHandle[j] != handle(hero)) return;
    Point from = origin == null ? actors.previous[j] : origin, to = position(hero);
    if (from == null || to == null || from.near(to)) return;
    int vision = actors.previousHeroMask[j] & input.mask(hero) & input.mask(game.hero(c.slot()));
    journal.add(
        journal.moves,
        c.time(),
        c.time(),
        c.id(),
        j,
        x(from),
        y(from),
        x(to),
        y(to),
        vision,
        handle(hero),
        0,
        serial);
    actors.instantCuts.add(j);
  }

  private Point observe(Cast c, Log l, Entity unit, Point start) throws IOException {
    if (POLARITY.equals(c.key())) polarity(c, unit);
    return start;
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
    // The public event list intentionally omits private motion controllers.
    // Recover only their clocks, never a unit identity from a display name.
    if (game.active()
        && realTarget
        && "magnataur".equals(actor)
        && k != null
        && (k.startsWith("modifier_mars_")
            || k.startsWith("modifier_magnataur_")
            || "modifier_knockback".equals(k))
        && (type.equals("modifier_add") || type.equals("modifier_remove")))
      intervals.motionTimes.merge(
          new MotionStamp(actor, target, k, type.equals("modifier_add")),
          input.logTime(e),
          (a, b) -> a.equals(b) ? a : -1);
  }

  private boolean consume(Modifier m, int tick, int j) throws IOException {
    return magnusModifier(m, tick);
  }

  private void displacement(Modifier m, Cast c, int j, int tick, Point origin, boolean instant)
      throws IOException {
    if (j < 0 || c.slot() < 0 || m.serial() <= 0 || input.slot(m.parent()) != j) return;
    Object[] link = timedLink(m, j, c.slot(), c.key(), tick, c.id());
    if (instant) {
      instantPull(c, j, origin, m.serial());
      return;
    }
    if (c.tick() == tick
        && (m.name().equals("modifier_magnataur_skewer_movement")
            || m.name().equals("modifier_magnataur_horn_toss"))) link[0] = c.time();
    Entity hero = game.hero(j);
    if (!actors.previousHeroAlive[j] || actors.previousHeroHandle[j] != handle(hero)) return;
    Point start = origin;
    if (start == null && SKEWER.equals(c.key())) start = magnusLanding(c, j);
    if (start == null) start = actors.previous[j];
    if (start == null) return;
    int vision = actors.previousHeroMask[j] & input.mask(hero) & input.mask(game.hero(c.slot()));
    forceIndex.displacements.put(m.serial(), new Displacement(m, c, j, start, vision, link));
  }

  private boolean displaced(Displacement d) throws IOException {
    Modifier m = d.mod();
    int j = d.target(), from = (int) d.link()[0], end = (int) d.link()[9];
    Entity hero = game.hero(j);
    boolean lost =
        handle(hero) != m.parent() || !awake(hero) || tablesIn.deleted.contains(m.parent());
    Point to = null;
    if (lost) {
      // Keep the observed prefix of a fatal displacement. A death
      // position or replacement handle must not become its landing.
      if (end < 0) {
        d.link()[9] = end = Math.max(from, input.now);
        intervals.remove(m.serial());
        intervals.heroEffects.remove(m.serial(), d.link());
      }
      if (actors.previousHeroAlive[j] && actors.previousHeroHandle[j] == m.parent())
        to = actors.previous[j];
    } else if (MAG_WAVE.equals(d.cast().key())
        && actors.instantCuts.contains(j)
        && actors.previousHeroHandle[j] == m.parent()
        && actors.previousHeroAlive[j]) {
      // A blink or phase can remove the controller in its launch
      // packet. Its destination belongs to that next skill.
      to = actors.previous[j];
    } else if ("modifier_magnataur_horn_toss".equals(m.name())) {
      to = magnusLanding(d.cast(), j);
      if (to != null && end < 0) end = input.now;
    }
    if (end < 0 && game.active()) return false;
    if (end < 0) end = input.now;
    if (to == null && !lost) to = position(hero);
    if (to == null || end <= from || d.from().near(to)) return true;
    int vis =
        d.vision()
            & (lost ? actors.previousHeroMask[j] : input.mask(hero))
            & input.mask(game.hero(d.cast().slot()));
    journal.add(
        journal.moves,
        from,
        end,
        d.cast().id(),
        j,
        x(d.from()),
        y(d.from()),
        x(to),
        y(to),
        vis,
        m.parent(),
        0,
        m.serial());
    return true;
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
    if (MAG_WAVE.equals(k)
        && MAG_WAVE.equals(l.resource())
        && nativeMagnus(cast)
        && cast.source() == l.source()) {
      int radius = 200 + traits.areaBonus(cast);
      if (Math.abs(radius - l.fowRadius()) < 1) line[18] = line[19] = radius;
    }
    travel.linearSources.put(l.id(), "magnataur");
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
        if (((HORN + "_debuff").equals(p.name) || (HORN + "_land").equals(p.name))
            && cp.hasFallbackPosition()) {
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

  private void particleStart(int id, Particle p) throws IOException {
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
    if (POLARITY.equals(p.name) && rules.enabled(POLARITY)) {
      if (effects.endedParticles.contains(id) || input.now - p.created > 1200) return true;
      else p.age++;
      return false;
    }
    if (effects.endedParticles.contains(id)) {
      return true;
    }
    if (p.dirty) particleStart(id, p);
    p.dirty = false;
    return p.used || ++p.age > 3;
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
    intervals.register("magnataur", m);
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
