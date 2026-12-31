package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.wire.shared.demo.proto.DemoUserMessages.CUserMsg_ParticleManager;

/** Match-local evidence and event handlers for dark_seer. */
final class HeroDarkSeerEvents {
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
  private final BattleAttributes traits;
  private final BattleUnitEvents unitFilters;
  private final BattleParticleEvents particlesIn;

  static void install(BattleRegistry registry) {
    new HeroDarkSeerEvents(registry);
  }

  private HeroDarkSeerEvents(BattleRegistry registry) {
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
    traits = registry.require(BattleAttributes.class);
    unitFilters = registry.require(BattleUnitEvents.class);
    particlesIn = registry.require(BattleParticleEvents.class);
    registry.require(BattleCycle.class).reset.on("dark_seer", 0, this::reset);
    registry
        .require(BattleObjectEvents.class)
        .beforeModifiers
        .on("dark_seer", 10, this::beforeModifiers);
    registry.require(BattleObjectEvents.class).beforeStates.on("dark_seer", 10, this::beforeStates);
    registry.require(BattleObjectEvents.class).afterMotions.on("dark_seer", 20, this::afterMotions);
    registry
        .require(BattleCompletion.class)
        .beforeConnections
        .on("dark_seer", 30, this::beforeConnections);
    registry.require(BattleModifierEvents.class).consume.on("dark_seer", 190, this::consume);
    registry.require(BattleModifierEvents.class).carrier.on("dark_seer", this::carrier);
    registry.require(BattleModifierEvents.class).unit.on("dark_seer", this::unit);
    registry.require(BattleParticleEvents.class).control.on("dark_seer", this::control);
    registry.require(BattleParticleEvents.class).pulse.on("dark_seer", this::pulse);
    registry.require(BattleParticleEvents.class).advance.on("dark_seer", this::advanceParticle);
    registry.require(BattleTableEvents.class).endAt.on("dark_seer", this::endAt);
  }

  private static final String VACUUM = "dark_seer_vacuum",
      SHELL = "dark_seer_ion_shell",
      SURGE = "dark_seer_surge",
      PUNCH = "dark_seer_normal_punch",
      TRAIL = SURGE + "_trail";
  private static final int SHELL_UNIT = 0,
      WALL_COPY = 1,
      PUNCH_COPY = 2,
      PUNCH_PUSH = 3,
      SURGE_PATCH = 4,
      COPY_PUSH = 5,
      COPY_STUN = 6;
  private final List<Object[]> seerUnits = new ArrayList<>();
  private final Map<Integer, SeerUnit> seerLive = new LinkedHashMap<>();
  private final Map<Integer, Motion> pulls = new LinkedHashMap<>();
  private final Map<Integer, Modifier> surging = new LinkedHashMap<>();
  private final Map<Integer, Area> walls = new LinkedHashMap<>();

  private record PunchTrigger(int time, Modifier mod, int model) {}

  private final List<PunchTrigger> punchTriggers = new ArrayList<>();

  // A duplicate is its own entity. Never follow its model's selected hero.
  private final class SeerUnit {
    final int from, kind, actor, target, original, wall;
    final Modifier mod;
    final List<Integer> path = new ArrayList<>();

    SeerUnit(int at, int kind, int actor, int target, Modifier m, int original, int wall) {
      from = at;
      this.kind = kind;
      this.actor = actor;
      this.target = target;
      mod = m;
      this.original = original;
      this.wall = wall;
    }

    void sample(int at, Point p, int vis) throws IOException {
      if (p == null) return;
      int n = path.size();
      if (n > 0
          && (at <= path.get(n - 4)
              || path.get(n - 3) == p.ix() && path.get(n - 2) == p.iy() && path.get(n - 1) == vis))
        return;
      journal.point();
      path.add(at);
      path.add(p.ix());
      path.add(p.iy());
      path.add(vis);
    }

    void finish(int end) throws IOException {
      if (end <= from || path.isEmpty()) return;
      trimAfter(path, 4, end);
      if (!path.isEmpty())
        journal.add(
            seerUnits,
            from,
            end,
            kind,
            actor,
            target,
            mod.parent(),
            original,
            mod.ability(),
            mod.serial(),
            wall,
            path);
    }
  }

  private boolean seerModifier(Modifier m, int tick) throws IOException {
    if (m.isAura()) return false;
    int actor = input.slot(m.caster()), j = input.slot(m.parent());
    if (m.name().equals("modifier_darkseer_wallofreplica_illusion")
        || m.name().equals("modifier_darkseer_normal_punch_illusion")) {
      if (j < 0 && m.parent() == m.caster()) seerCopy(m);
      return true;
    }
    if (actor < 0) return false;
    String k =
        switch (m.name()) {
          case "modifier_dark_seer_vacuum" -> VACUUM;
          case "modifier_dark_seer_surge" -> SURGE;
          case "modifier_dark_seer_ion_shell" -> SHELL;
          case "modifier_stunned", "modifier_knockback" -> PUNCH;
          default -> null;
        };
    if (k == null || !rules.enabled(k) || !k.equals(input.spell(input.entity(m.ability()))))
      return false;
    Cast c = castIndex.byAbility.get(m.ability());
    if (VACUUM.equals(k)) {
      if (j >= 0
          && c != null
          && c.source() == m.caster()
          && c.tick() == tick
          && actors.previous[j] != null)
        pulls.put(
            m.serial(),
            new Motion(
                c, j, c.time(), actors.previous[j], input.mask(input.entity(m.parent())), null));
    } else if (PUNCH.equals(k) && j < 0) {
      int model = integer(n(input.entity(m.parent()), "m_hReplicatingOtherHeroModel"), 0);
      if (input.slot(model) >= 0 && m.duration() > 0) {
        int type = m.name().equals("modifier_knockback") ? COPY_PUSH : COPY_STUN;
        seerLive.put(
            m.serial(),
            new SeerUnit(input.now, type, actor, input.slot(model), m, model, m.duration()));
      }
    } else if (PUNCH.equals(k) && m.name().equals("modifier_knockback")) {
      if (j >= 0 && m.duration() > 0) {
        int at = statusTime(tick, j, actor, m.name(), true, input.now);
        SeerUnit u = new SeerUnit(at, PUNCH_PUSH, actor, j, m, m.parent(), 0);
        u.sample(at, actors.previous[j], input.mask(input.entity(m.parent())));
        seerLive.put(m.serial(), u);
      }
    } else if (m.duration() > 0) {
      if (SURGE.equals(k)) surging.put(m.serial(), m);
      if (j >= 0) timedLink(m, j, actor, k, tick);
      else if (SHELL.equals(k)) {
        int at = c != null && c.tick() == tick && c.source() == m.caster() ? c.time() : input.now;
        SeerUnit u = new SeerUnit(at, SHELL_UNIT, actor, -1, m, m.parent(), 0);
        u.sample(at, position(input.entity(m.parent())), input.mask(input.entity(m.parent())));
        seerLive.put(m.serial(), u);
      }
    }
    return true;
  }

  private void seerCopy(Modifier m) throws IOException {
    boolean wall = m.name().equals("modifier_darkseer_wallofreplica_illusion");
    String skill = wall ? "dark_seer_wall_of_replica" : PUNCH;
    if (!rules.enabled(skill) || !skill.equals(input.spell(input.entity(m.ability())))) return;
    Entity e = input.entity(m.parent());
    int original = integer(n(e, "m_hReplicatingOtherHeroModel"), 0), j = input.slot(original);
    if (j < 0 || !Objects.equals(input.definition(e), game.heroName(j))) return;
    int actor = -1, anchor = 0;
    if (wall) {
      // CP1 binds original -> replica. Its remaining lifetime selects
      // the source thinker even if several walls share the ability.
      for (Particle p : effects.particles.values())
        if (p.age == 0
            && p.name.equals("dark_seer_wall_of_replica" + "_replicate")
            && p.owner == original
            && p.victim == m.parent()) {
          for (Area z : walls.values())
            if (z.cast.source() == p.caster
                && z.cast.ability() == m.ability()
                && Math.abs(z.from + z.normal - input.now - m.duration()) <= 120) {
              if (anchor != 0) return;
              actor = z.cast.slot();
              anchor = z.parent;
            }
          // A contact in the wall's creation packet precedes the
          // particle-area pass. Its thinker is already in this packet.
          for (Modifier w : tablesIn.pendingMods)
            if (w.name().equals("modifier_" + skill)
                && w.caster() == p.caster
                && w.ability() == m.ability()
                && Math.abs(w.duration() - m.duration()) <= 100) {
              if (anchor != 0) return;
              actor = input.slot(w.caster());
              anchor = w.parent();
            }
        }
    } else {
      // Punch can hit an illusion or stun without a knockback.
      for (PunchTrigger hit : punchTriggers)
        if (hit.model == original
            && hit.mod.ability() == m.ability()
            && input.now - hit.time >= 0
            && input.now - hit.time < 1000) {
          if (actor >= 0) return;
          actor = input.slot(hit.mod.caster());
          anchor = hit.mod.parent();
        }
    }
    if (actor < 0
        || integer(n(e, "m_iTeamNum"), -1) != integer(n(game.hero(actor), "m_iTeamNum"), -2)
        || handle(game.reference(e, "m_hOwnerEntity"))
            != handle(game.reference(game.hero(actor), "m_hOwnerEntity"))) return;
    seerLive.put(
        m.serial(),
        new SeerUnit(input.now, wall ? WALL_COPY : PUNCH_COPY, actor, j, m, original, anchor));
  }

  private void seerPacket(int tick) throws IOException {
    for (var it = pulls.entrySet().iterator(); it.hasNext(); ) {
      var entry = it.next();
      Motion m = entry.getValue();
      if (!tablesIn.endedMods.contains(entry.getKey()) && input.now - m.start() < 1500) continue;
      it.remove();
      Point dest = position(game.hero(m.target()));
      int end =
          statusTime(tick, m.target(), m.cast().slot(), "modifier_" + VACUUM, false, input.now);
      if (tablesIn.endedMods.contains(entry.getKey())
          && dest != null
          && end > m.start()
          && m.from().distance(dest) > 1)
        journal.add(
            journal.moves,
            m.start(),
            end,
            m.cast().id(),
            m.target(),
            x(m.from()),
            y(m.from()),
            x(dest),
            y(dest),
            m.visibility());
    }
    for (var it = seerLive.values().iterator(); it.hasNext(); ) {
      SeerUnit u = it.next();
      Modifier m = u.mod;
      Entity e = input.entity(m.parent());
      boolean done =
          tablesIn.endedMods.contains(m.serial())
              || tablesIn.deleted.contains(m.parent())
              || e == null
              || integer(n(e, "m_iHealth"), 1) <= 0;
      int t =
          done && u.kind == PUNCH_PUSH
              ? statusTime(tick, u.target, u.actor, m.name(), false, input.now)
              : input.now;
      if (!done || u.kind == PUNCH_PUSH || u.kind == COPY_PUSH)
        u.sample(Math.max(t, u.from), position(e), input.mask(e));
      if (done) {
        u.finish(t);
        it.remove();
      }
    }
    punchTriggers.removeIf(hit -> input.now - hit.time >= 1000);
    walls
        .values()
        .removeIf(
            z ->
                tablesIn.endedMods.contains(z.serial)
                    || tablesIn.deleted.contains(z.parent)
                    || input.now >= z.from + z.normal);
  }

  private void surgePatch(int id, Particle p) throws IOException {
    if (p.origin == null
        || !good(p.caster)
        || !(p.speed > 0 && p.speed <= 15 && p.width > 0 && p.width <= 1000)) return;
    // Each emitted particle has its own thinker, centre, size and expiry.
    // A toggle-off, Blink or gap in vision never creates an interpolated strip.
    Modifier carrier = null;
    float nearest = 100;
    for (Modifier m : surging.values()) {
      Point xy = position(input.entity(m.parent()));
      if (xy == null) continue;
      float distance = xy.distance(p.origin);
      int j = input.slot(m.parent());
      if (j >= 0 && actors.previous[j] != null)
        distance = Math.min(distance, actors.previous[j].distance(p.origin));
      if (distance < nearest) {
        nearest = distance;
        carrier = m;
      }
    }
    if (carrier == null) return;
    int actor = input.slot(carrier.caster());
    if (actor < 0) return;
    int radius = Math.round(p.width);
    journal.add(
        seerUnits,
        input.now,
        input.now + millis(p.speed),
        SURGE_PATCH,
        actor,
        input.slot(carrier.parent()),
        p.caster,
        carrier.parent(),
        carrier.ability(),
        carrier.serial(),
        radius,
        List.of(input.now, x(p.origin), y(p.origin), input.mask(input.entity(p.caster))));
    p.used = true;
  }

  private void reset() {
    seerLive.clear();
    pulls.clear();
    surging.clear();
    walls.clear();
    punchTriggers.clear();
  }

  private void beforeModifiers(int tick) throws IOException {
    for (Modifier m : tablesIn.pendingMods)
      if (m.name().equals("modifier_stunned")
          && PUNCH.equals(input.spell(input.entity(m.ability())))) {
        int model =
            input.slot(m.parent()) >= 0
                ? m.parent()
                : integer(n(input.entity(m.parent()), "m_hReplicatingOtherHeroModel"), 0);
        if (input.slot(model) >= 0) punchTriggers.add(new PunchTrigger(input.now, m, model));
      }
  }

  private void beforeStates(int tick) throws IOException {
    seerPacket(tick);
  }

  private void afterMotions(int tick) throws IOException {
    // A final trail patch can arrive in the packet removing Surge.
    if (!surging.isEmpty()) surging.keySet().removeAll(tablesIn.endedMods);
  }

  private void beforeConnections(Map<String, Object> out) throws IOException {
    for (SeerUnit u : seerLive.values()) u.finish(input.now + 1);
    if (!seerUnits.isEmpty()) out.put("seerUnits", seerUnits);
  }

  private boolean consume(Modifier m, int tick, int j) throws IOException {
    return seerModifier(m, tick);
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
    if (c.key().equals("dark_seer_wall_of_replica") && rules.enabled(c.key())) return;
    Area z = areaRows.begin(c, m.parent(), serial, start, m.duration(), position(parent), evidence);
    areaRows.active.put(m.parent(), z);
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
      if (i == 2 && TRAIL.equals(p.name)) p.speed = v.getX();
      if (i == 1) {
        p.end = world(v.getX(), v.getY());
        p.endZ = v.getZ();
      }
      if (i == 3 && TRAIL.equals(p.name) && v.getX() == v.getY()) p.width = v.getX();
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

  private void measuredAxis(int id, Particle p, String skill, Point end, int width, int length) {
    if (p.origin == null || end == null || !good(p.caster)) return;
    Cast c = castIndex.closest(skill, p.caster, 0, 750);
    if (c == null || !rules.enabled(c.key())) return;
    // Wall of Replica spans the terrain in three dimensions. Keep
    // the measured XY endpoints on the map, even on a ramp.
    double measured = p.origin.distance(end);
    if (skill.equals("dark_seer_wall_of_replica")) {
      measured = Math.hypot(measured, p.endZ - p.startZ);
      length += traits.areaBonus(c);
    }
    int evidence = BattleRules.PARTICLE | BattleRules.SPECIAL | BattleRules.VECTOR;
    if (Math.abs(measured - length) > 1) return;
    int duration = skill.equals("dark_seer_wall_of_replica") ? 30000 : 0;
    Modifier wall = null;
    if (skill.equals("dark_seer_wall_of_replica"))
      for (Modifier m : tablesIn.pendingMods)
        if (m.name().equals("modifier_" + skill)
            && m.caster() == c.source()
            && m.ability() == c.ability()) wall = m;
    Area z =
        areaRows.begin(
            c,
            wall == null ? 0 : wall.parent(),
            wall == null ? 0 : wall.serial(),
            Math.max(c.time(), input.now),
            duration,
            p.origin,
            evidence);
    if (wall != null) {
      z.normal = wall.duration();
      walls.put(wall.parent(), z);
    }
    z.axisEnd = end;
    z.radius = width;
    areaRows.particleAreas.put(id, z);
    p.used = true;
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
    if (TRAIL.equals(p.name) && rules.enabled(SURGE)) {
      surgePatch(id, p);
      return;
    }
    String instant = rules.flash(p.name);
    if (instant != null) {
      particlesIn.pulse(instant, p, instant);
      return;
    }
    if (p.name.equals("dark_seer_wall_of_replica")) {
      measuredAxis(id, p, "dark_seer_wall_of_replica", p.end, 0, 1300);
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
    intervals.register("dark_seer", m);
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
