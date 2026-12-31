package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import io.github.fenghanyue.dotareplay.BattleParticles.Shot;
import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.wire.dota.common.proto.DOTAModifiers.CDOTAModifierBuffTableEntry;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;

/** Match-local evidence and event handlers for brewmaster. */
final class HeroBrewmasterEvents {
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
  private final BattleParticleEvents particlesIn;

  static void install(BattleRegistry registry) {
    new HeroBrewmasterEvents(registry);
  }

  private HeroBrewmasterEvents(BattleRegistry registry) {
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
    particlesIn = registry.require(BattleParticleEvents.class);
    registry.require(BattleRegions.class).register("brewmaster", Region::new);
    registry.require(BattleCycle.class).reset.on("brewmaster", 0, this::reset);
    registry
        .require(BattleObjectEvents.class)
        .beforeStates
        .on("brewmaster", 70, this::beforeStates);
    registry.require(BattleObjectEvents.class).beforeUnits.on("brewmaster", 20, this::beforeUnits);
    registry.require(BattleCompletion.class).unitRows.on("brewmaster", 30, this::unitRows);
    registry.require(BattleCompletion.class).lastRows.on("brewmaster", 10, this::lastRows);
    registry.require(BattleTableEvents.class).refresh.on("brewmaster", this::refresh);
    registry.require(BattleTableEvents.class).forget.on("brewmaster", this::forget);
    registry.require(BattleCompletion.class).lastTracked.on("brewmaster", 0, this::lastTracked);
    registry.require(BattleObjectEvents.class).tracked.on("brewmaster", 0, this::tracked);
    registry.require(BattleModifierEvents.class).consume.on("brewmaster", 320, this::consume);
    registry.require(BattleUnitEvents.class).spawn.on("brewmaster", this::spawn);
    registry.require(BattleParticleEvents.class).destroy.on("brewmaster", this::destroy);
    registry.require(BattleParticleEvents.class).pulse.on("brewmaster", this::pulse);
    registry.require(BattleParticleEvents.class).advance.on("brewmaster", this::advanceParticle);
  }

  private static final String BREW_SPLIT = "brewmaster_primal_split",
      BREW_ROCK = "brewmaster_earth_hurl_boulder",
      BREW_CYCLONE = "brewmaster_storm_cyclone",
      BREW_PULL = "brewmaster_fire_pull",
      BREW_MOVEMENT = "modifier_brewmaster_void_astral_pull_movement";
  private final Map<Integer, Cast> splitBodies = new HashMap<>();
  private final List<Object[]> brewSpirits = new ArrayList<>(), brewPulls = new ArrayList<>();
  private final Map<Integer, FirePull> firePulls = new LinkedHashMap<>();

  // The type-30 vector immediately precedes the target order. It proves
  // the direction the player chose, never the destination of either unit.
  private Point pullVector(Cast c) {
    Order vector = null;
    for (Order o : commands.orders) {
      if (o.source() != c.source()
          || c.ability() != o.ability()
          || o.target() != c.target()
          || o.tick() > c.tick()
          || c.tick() - o.tick() > ORDER_TICKS) continue;
      if (o.type() == 30) vector = o;
      if (o.type() == 6
          && vector != null
          && o.tick() >= vector.tick()
          && o.tick() - vector.tick() <= 2
          && vector.sequence() + 1 == o.sequence()
          && o.sequence() == commands.consumedOrders.getOrDefault(c.source(), -1))
        return vector.point();
    }
    return null;
  }

  // Fire and the carried unit have separate motion controllers. A
  // second controller on the same ability is required even for allies.
  private final class FirePull {
    final Cast cast;
    final int fire, target, ally;
    final Point vector;
    final List<Integer> track = new ArrayList<>();

    FirePull(Cast c, int casterSerial, int targetSerial) {
      cast = c;
      fire = casterSerial;
      target = targetSerial;
      vector = pullVector(c);
      ally =
          integer(n(input.entity(c.source()), "m_iTeamNum"), 0)
                  == integer(n(input.entity(c.target()), "m_iTeamNum"), -1)
              ? 1
              : 0;
    }

    boolean sample() throws IOException {
      Entity a = input.entity(cast.source()), b = input.entity(cast.target());
      Point p = position(a), q = position(b);
      if (p == null
          || q == null
          || tablesIn.deleted.contains(cast.source())
          || tablesIn.deleted.contains(cast.target())
          || integer(n(a, "m_iHealth"), 0) <= 0
          || integer(n(b, "m_iHealth"), 0) <= 0) {
        finish(input.now, null, 0);
        return false;
      }
      if (tablesIn.endedMods.contains(target) || tablesIn.endedMods.contains(fire)) {
        finish(input.now, q, input.mask(a) & input.mask(b));
        return false;
      }
      int at = track.isEmpty() ? cast.time() : input.now;
      if (track.isEmpty() || at > track.get(track.size() - 7)) {
        journal.point();
        Collections.addAll(track, at, x(p), y(p), input.mask(a), x(q), y(q), input.mask(b));
      }
      return true;
    }

    void finish(int end, Point released, int visibility) throws IOException {
      trimAfter(track, 7, end - 1);
      if (!track.isEmpty())
        journal.add(
            brewPulls,
            cast.time(),
            end,
            cast.id(),
            fire,
            target,
            ally,
            x(vector),
            y(vector),
            x(released),
            y(released),
            visibility,
            track);
    }
  }

  private boolean brewModifier(Modifier m, int j, int tick) throws IOException {
    if (m.isAura()
        || !("modifier_stunned".equals(m.name()) || m.name().startsWith("modifier_brewmaster_")))
      return false;
    Cast c = castIndex.byAbility.get(m.ability());
    if (c == null || c.source() != m.caster() || !rules.enabled(c.key())) return false;
    if (BREW_SPLIT.equals(c.key())
        && ("modifier_" + BREW_SPLIT).equals(m.name())
        && j >= 0
        && j == c.slot()
        && m.parent() == c.source()
        && m.duration() > 0
        && input.now - c.time() <= 2000) {
      splitBodies.put(m.serial(), c);
      actors.instantCuts.add(j);
    } else if (c.slot() < 0 && c.target() == m.parent() && input.now - c.time() <= 4000) {
      if (BREW_PULL.equals(c.key()) && BREW_MOVEMENT.equals(m.name()) && c.tick() == tick) {
        for (Modifier other : tablesIn.pendingMods)
          if (other.parent() == c.source()
              && other.caster() == c.source()
              && other.ability() == c.ability()
              && m.name().equals(other.name())
              && !tablesIn.endedMods.contains(other.serial())) {
            firePulls.put(m.serial(), new FirePull(c, other.serial(), m.serial()));
            break;
          }
        return true;
      }
      if (j < 0
          || m.duration() <= 0
          || !(BREW_ROCK.equals(c.key()) && "modifier_stunned".equals(m.name())
              || BREW_CYCLONE.equals(c.key()) && ("modifier_" + BREW_CYCLONE).equals(m.name())))
        return false;
    } else return false;
    Object[] row =
        a(
            input.now,
            j,
            journal.key(m.name()),
            c.slot(),
            m.aura(),
            m.serial(),
            m.parent(),
            m.caster(),
            journal.key(c.key()),
            -1,
            m.duration(),
            c.ability(),
            input.mask(input.entity(m.parent())),
            c.id());
    journal.add(journal.links, row);
    intervals.heroEffects.put(m.serial(), row);
    return true;
  }

  private void updateSpirits(int tick) throws IOException {
    for (var it = splitBodies.entrySet().iterator(); it.hasNext(); ) {
      var entry = it.next();
      if (!tablesIn.endedMods.contains(entry.getKey())) continue;
      Cast c = entry.getValue();
      it.remove();
      // A release can return the body away from the last Earth
      // observation. Insert an actual, non-interpolated hero sample.
      actors.instantCuts.add(c.slot());
      boolean dead = integer(n(input.entity(c.source()), "m_iHealth"), -1) == 0, cancel = false;
      if (!dead && (c.flags() & 2) != 0)
        for (Order o : commands.orders) {
          if (o.tick() != tick || o.type() != 8 || !(BREW_SPLIT + "_cancel").equals(o.key()))
            continue;
          Area z = areaRows.active.get(o.source());
          if (z != null && z.cast == c && z.health != null) cancel = true;
        }
      for (Area z : areaRows.active.values())
        if (z.cast == c && z.health != null && z instanceof Region spirit)
          spirit.brewExit = dead ? 1 : cancel ? 3 : 2;
    }
    for (var it = firePulls.values().iterator(); it.hasNext(); )
      if (!it.next().sample()) it.remove();
  }

  // Two linear dummy projectiles carry the barrel and the wider spray.
  // Only the visible barrel has both world endpoints (CP0/CP3) and CP1
  // speed. Pair it with the independent landing particle by cast number.
  private record Barrel(int id, Shot shot) {}

  private final Map<Integer, Barrel> barrels = new HashMap<>();

  private void brewParticle(int id, Particle p) throws IOException {
    boolean barrel = BARREL.equals(p.name);
    String key = barrel ? CINDER : CLAP;
    if (!rules.enabled(key)
        || p.origin == null
        || !good(p.caster)
        || p.rx <= 0
        || p.rx != p.ry
        || p.rx != p.rz) return;
    Cast c = castIndex.closest(key, p.caster, 0, 100);
    if (c == null || c.slot() < 0 || Math.abs(c.time() - input.now) > 100) return;
    if (barrel) {
      if (p.axis == null || p.rx != 950 || p.origin.distance(p.axis) < 1) return;
      barrels.put(c.id(), new Barrel(id, new Shot(c, c.time(), p.origin, p.axis, p.rx, 0)));
    } else {
      if (p.rx > 4000 || !markers.flashes.add(c.id())) return;
      int proof =
          BattleRules.INSTANT | BattleRules.PARTICLE | BattleRules.SPECIAL | BattleRules.SIZE;
      journal.add(
          journal.regions,
          c.time(),
          c.time(),
          c.id(),
          c.source(),
          p.origin.x(),
          p.origin.y(),
          p.rx,
          0,
          input.mask(input.entity(c.source())),
          proof,
          c.time(),
          List.of(),
          List.of(),
          BattleRules.RING,
          c.time(),
          0,
          0,
          0,
          c.time(),
          -1,
          p.rx,
          400 + traits.areaBonus(c),
          input.now,
          input.now,
          -1);
    }
    p.used = true;
  }

  private static final String CINDER = "brewmaster_cinder_brew",
      CLAP = "brewmaster_thunder_clap",
      BARREL = "brewmaster_barrel_of_ale";
  private final List<Object[]> brewStates = new ArrayList<>();
  private final Map<Integer, Float> brewExpiry = new HashMap<>();
  private final Set<Integer> ignited = new HashSet<>();

  private final class Region extends Area {
    private int brewExit;

    Region(Cast cast, int parent, int serial, int start, int duration, Point center, int flags) {
      super(
          game.profile,
          "brewmaster",
          input.now,
          cast,
          parent,
          serial,
          start,
          duration,
          center,
          flags);
      health =
          cast.slot() >= 0
                  && (flags & BattleRules.SUMMON) != 0
                  && (BREW_SPLIT.equals(cast.key()) && rules.enabled(BREW_SPLIT))
              ? new ArrayList<>()
              : null;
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
      if (health != null) {
        int max = integer(n(parentEntity, "m_iMaxHealth"), 0),
            hp = integer(n(parentEntity, "m_iHealth"), 0);
        if (hp <= 0 || max <= 0) return;
        int at = Math.max(input.now, from),
            percent = Math.min(100, Math.max(1, Math.round(100f * hp / max)));
        if (!game.active()) trimAfter(health, 2, at);
        int n = health.size();
        if (n > 0 && health.get(n - 2) == at) health.set(n - 1, percent);
        else if (n == 0 || health.get(n - 1) != percent) {
          journal.point();
          health.add(at);
          health.add(percent);
        }
      }
      append(journal, game, input.now, p, vis);
    }

    @Override
    void onEnd(int end, int castId) throws IOException {
      int packetEnd = end;
      if (center == null || end <= from || observed >= end) {
        journal.note("noAreaPosition");
        return;
      }
      if (health != null) {
        trimAfter(health, 2, end - 1);
        trimAfter(changes, 4, end - 1);
        if (cast.id() < 0) changes.addAll(0, List.of(from, center.ix(), center.iy(), firstMask));
        if (!health.isEmpty() && health.get(0) == from) {
          if (brewExit == 0 && integer(n(input.entity(parent), "m_iHealth"), -1) == 0) brewExit = 1;
          journal.add(brewSpirits, from, end, cast.id(), parent, brewExit, health);
        }
        if (cast.id() < 0) return;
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
          || serial == 0 && integer(n(input.entity(parent), "m_iHealth"), 1) == 0) {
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
    trackedDebuffs.clear();
    brewExpiry.clear();
    ignited.clear();
    barrels.clear();
    splitBodies.clear();
    firePulls.clear();
  }

  private void beforeStates(int tick) throws IOException {
    if (!splitBodies.isEmpty() || !firePulls.isEmpty()) updateSpirits(tick);
  }

  private void beforeUnits(int tick) throws IOException {
    if (!barrels.isEmpty()) barrels.values().removeIf(b -> input.now - b.shot.from > 3000);
  }

  private void unitRows(Map<String, Object> out) throws IOException {
    if (!brewStates.isEmpty()) out.put("brewStates", brewStates);
  }

  private void lastRows(Map<String, Object> out) throws IOException {
    for (FirePull pull : firePulls.values()) pull.finish(input.now + 1, null, 0);
    if (!brewSpirits.isEmpty()) out.put("brewSpirits", brewSpirits);
    if (!brewPulls.isEmpty()) out.put("brewPulls", brewPulls);
  }

  private boolean refresh(int id, String k, CDOTAModifierBuffTableEntry entry, Modifier old) {
    boolean cinder = entry != null && ("modifier_" + CINDER).equals(k) && rules.enabled(CINDER);
    if (cinder && entry.hasCreationTime() && entry.hasDuration()) {
      // The physical barrel hit is not ignition. The same serial gets
      // a new start and *remaining* duration on ignition. Compare the
      // two expiry stamps, including same-tick updates and resistance.
      int serial = entry.getSerialNum();
      float expiry = entry.getCreationTime() + entry.getDuration();
      Float previous = brewExpiry.put(serial, expiry);
      if (previous != null
          && expiry > previous + 0.05f
          && expiry <= previous + 3.01f
          && old != null
          && old.serial() == serial
          && old.parent() == entry.getParent()
          && old.ability() == entry.getAbility()
          && ignited.add(serial)) {
        Modifier burning =
            new Modifier(
                serial,
                old.parent(),
                old.caster(),
                old.ability(),
                old.aura(),
                old.name(),
                entry.getAbilityLevel(),
                millis(entry.getDuration()),
                old.isAura());
        tablesIn.modifiers.put(id, burning);
        tablesIn.pendingMods.add(burning);
        return true;
      }
    }
    return false;
  }

  private void forget(Modifier old) {
    if (("modifier_" + CINDER).equals(old.name())) {
      brewExpiry.remove(old.serial());
      ignited.remove(old.serial());
    }
  }

  private final Map<Integer, TrackedDebuff> trackedDebuffs = new LinkedHashMap<>();

  // A modifier on an unselected Meepo or another carrier needs a
  // separate position and vision stream. Never borrow a roster path.
  private final class TrackedDebuff {
    final Modifier m;
    final List<Object[]> rows;
    final int from, kind, target, actor, targetMask, sourceMask;
    final boolean copy;
    final List<Integer> track = new ArrayList<>();

    TrackedDebuff(
        List<Object[]> rows, Modifier m, int kind, int target, int actor, boolean copy, int start) {
      this.rows = rows;
      from = start;
      this.m = m;
      this.kind = kind;
      this.target = target;
      this.actor = actor;
      this.copy = copy;
      targetMask = input.mask(input.entity(m.parent()));
      sourceMask = input.mask(input.entity(m.caster()));
    }

    void sample() throws IOException {
      if (!copy) return;
      Entity unit = input.entity(m.parent());
      Point point = position(unit);
      int x = x(point), y = y(point), vis = input.mask(unit), n = track.size();
      if (point == null
          || n > 0 && track.get(n - 3) == x && track.get(n - 2) == y && track.get(n - 1) == vis)
        return;
      journal.point();
      track.add(n == 0 ? from : input.now);
      track.add(x);
      track.add(y);
      track.add(vis);
    }

    void close(int end) throws IOException {
      trimAfter(track, 4, end - 1);
      if (end <= from || copy && track.isEmpty()) return;
      Object[] row =
          a(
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
              copy ? 1 : 0,
              track);
      journal.add(rows, row);
    }
  }

  private void lastTracked() throws IOException {
    for (TrackedDebuff state : trackedDebuffs.values()) state.close(input.now + 1);
  }

  private void tracked(int tick) throws IOException {
    for (var it = trackedDebuffs.values().iterator(); it.hasNext(); ) {
      TrackedDebuff state = it.next();
      if (tablesIn.endedMods.contains(state.m.serial()) || endedUnit(state.m.parent())) {
        int end = input.now;
        state.close(end);
        it.remove();
      } else state.sample();
    }
    for (Modifier m : tablesIn.pendingMods) {
      if (!("modifier_" + CINDER).equals(m.name()) && !("modifier_" + CLAP).equals(m.name()))
        continue;
      int kind = m.name().endsWith(CLAP) ? 2 : ignited.contains(m.serial()) ? 1 : 0;
      if (kind < 0 || tablesIn.endedMods.contains(m.serial()) || endedUnit(m.parent())) continue;
      int actor = input.slot(m.caster()), target = input.slot(m.parent());
      if (actor < 0 || m.caster() == m.parent()) continue;
      String button = input.spell(input.entity(m.ability()));
      String expected = kind == 2 ? CLAP : CINDER;
      if (m.isAura() || m.duration() <= 0 || !expected.equals(button) || !rules.enabled(expected))
        continue;
      Entity unit = input.entity(m.parent());
      boolean copy = target < 0;
      if (copy) {
        // A Geomancer has no selected-hero path. Keep the attacked
        // handle and its own vision/position, never the main hero's.
        if (!"meepo".equals(game.unitName(unit))) continue;
        target = input.ownerSlot(unit);
        if (target < 0 || !"meepo".equals(game.heroName(target))) continue;
      }
      if (Objects.equals(game.team(actor), game.team(target))) continue;
      TrackedDebuff state = new TrackedDebuff(brewStates, m, kind, target, actor, copy, input.now);
      TrackedDebuff prior = trackedDebuffs.put(m.serial(), state);
      if (prior != null) prior.close(input.now);
      state.sample();
    }
  }

  private boolean consume(Modifier m, int tick, int j) throws IOException {
    return brewModifier(m, j, tick);
  }

  private void spawn(String ability, int handle, Entity e, int tick, String specific, String unit)
      throws IOException {
    Entity owner = game.reference(e, "m_hOwnerEntity");
    if (owner == null) return;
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

  private void finishShot(Shot shot, int id, int end, boolean clipped) throws IOException {
    float len = shot.origin.distance(shot.aim);
    float scale = shot.speed / len;
    Object[] row =
        a(
            shot.from,
            Math.max(shot.from, end),
            journal.key(shot.cast.key()),
            shot.cast.slot(),
            -1,
            2,
            shot.cast.id(),
            shot.cast.source(),
            0,
            id,
            shot.origin.x(),
            shot.origin.y(),
            (shot.aim.x() - shot.origin.x()) * scale,
            (shot.aim.y() - shot.origin.y()) * scale,
            0,
            0,
            len,
            0,
            0,
            0);
    if (clipped) {
      row = Arrays.copyOf(row, 21);
      row[20] = BattleRules.CLIPPED;
    }
    journal.add(journal.flights, row);
  }

  private void destroy(int id, Particle p) throws IOException {
    if (BARREL.equals(p.name)) brewParticle(id, p);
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
    if (CINDER.equals(skill)) {
      Barrel barrel = barrels.remove(cast.id());
      if (barrel != null && barrel.shot.aim.near(p.origin) && at > cast.time())
        finishShot(barrel.shot, barrel.id, at, false);
    }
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
    if (CLAP.equals(p.name) || BARREL.equals(p.name)) {
      brewParticle(id, p);
      return;
    }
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

  private boolean endedUnit(int h) {
    return tablesIn.deleted.contains(h) || integer(n(input.entity(h), "m_iHealth"), 0) <= 0;
  }
}
