package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleFlightIndex.Tracking;
import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.wire.shared.demo.proto.DemoUserMessages.CUserMsg_ParticleManager;

/** Match-local evidence and event handlers for medusa. */
final class HeroMedusaEvents {
  private static final class Data {
    float graspDelay, graspRadius;
  }

  private static Data data(Particle p) {
    return p.local(Data.class, Data::new);
  }

  private static final int ORDER_TICKS = 90;
  private final BattleInput input;
  private final BattleJournal journal;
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
  private final BattleAttributes traits;
  private final BattleUnitEvents unitFilters;
  private final BattleLaunchEvents flying;

  static void install(BattleRegistry registry) {
    new HeroMedusaEvents(registry);
  }

  private HeroMedusaEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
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
    traits = registry.require(BattleAttributes.class);
    unitFilters = registry.require(BattleUnitEvents.class);
    flying = registry.require(BattleLaunchEvents.class);
    registry.require(BattleCycle.class).reset.on("medusa", 0, this::reset);
    registry.require(BattleObjectEvents.class).beforeStates.on("medusa", 170, this::beforeStates);
    registry
        .require(BattleObjectEvents.class)
        .particleRemoved
        .on("medusa", 0, this::particleRemoved);
    registry
        .require(BattleObjectEvents.class)
        .beforeParticles
        .on("medusa", 10, this::beforeParticles);
    registry.require(BattleCompletion.class).earlyStatuses.on("medusa", 20, this::earlyStatuses);
    registry.require(BattleCompletion.class).unitRows.on("medusa", 10, this::unitRows);
    registry.require(BattleModifierEvents.class).consume.on("medusa", 270, this::consume);
    registry.require(BattleModifierEvents.class).carrier.on("medusa", this::carrier);
    registry.require(BattleModifierEvents.class).unit.on("medusa", this::unit);
    registry.require(BattleLaunchEvents.class).afterUpdate.on("medusa", 10, this::afterUpdate);
    registry.require(BattleLaunchEvents.class).launch.on("medusa", this::launch);
    registry.require(BattleParticleEvents.class).control.on("medusa", this::control);
    registry.require(BattleParticleEvents.class).advance.on("medusa", this::advanceParticle);
  }

  private static final String GORGON = "medusa_gorgon_grasp", GORGON_TELL = GORGON + "_tell";

  private record GraspRing(Area area, int launch, int expected) {}

  private final Map<Integer, GraspRing> graspRings = new HashMap<>();

  // One static tell (+r,-r,-r in CP1) and one fired particle both
  // independently encode the centre and radius of each arrow group.
  // The pair is emitted before the combat-log cast and destroyed together
  // when it lands, even when no hero was hit.
  private void graspRing(int id, Particle p) {
    if (!rules.enabled(GORGON)
        || p.origin == null
        || p.rx <= 0
        || p.rx > 2000
        || p.ry != -p.rx
        || p.rz != -p.rx
        || data(p).graspDelay < .7f
        || data(p).graspDelay > 1.4f
        || !good(p.caster)) return;
    Cast c = castIndex.closest(GORGON, p.caster, 0, 150);
    if (c == null
        || c.slot() < 0
        || !"medusa".equals(game.heroName(c.slot()))
        || Math.abs(c.time() - p.created) > 100) return;
    int launch = -1;
    for (var e : effects.particles.entrySet()) {
      Particle q = e.getValue();
      if (q.used
          || !GORGON.equals(q.name)
          || p.caster != q.caster
          || q.binding != q.caster
          || p.created != q.created
          || !p.origin.near(q.end)
          || Math.abs(data(p).graspDelay - data(q).graspDelay) > .001
          || Math.abs(p.rx - data(q).graspRadius) > .01) continue;
      if (launch != -1) {
        journal.note("gorgonAmbiguousTell");
        return;
      }
      launch = e.getKey();
    }
    if (launch == -1) return;
    int from = Math.max(c.time(), p.created);
    Area z =
        areaRows.begin(
            c,
            0,
            0,
            from,
            0,
            p.origin,
            BattleRules.PARTICLE | BattleRules.SIZE | BattleRules.WARNING | BattleRules.SPECIAL);
    z.radius = Math.round(p.rx);
    z.measured = p.rx;
    z.expected = traits.radius(c) + 50 * Math.round((data(p).graspDelay - .8f) / .25f);
    z.radiusAt = from;
    p.used = true;
    effects.particles.get(launch).used = true;
    graspRings.put(id, new GraspRing(z, launch, from + millis(data(p).graspDelay)));
  }

  private void graspLand(int id) throws IOException {
    GraspRing ring = graspRings.remove(id);
    if (ring == null) return;
    if (!effects.endedParticles.contains(ring.launch)
        || Math.abs(input.now - ring.expected) > 120) {
      journal.note("gorgonUnconfirmedLand");
      return;
    }
    Area z = ring.area;
    z.activated = input.now;
    z.finish(input.now + 420); // a brief landing cue, not the root's lifetime
  }

  private static final String GAZE = "medusa_stone_gaze",
      GAZE_SELF = "modifier_" + GAZE,
      GAZE_STONE = GAZE_SELF + "_stone",
      COLD_BLOODED = "medusa_cold_blooded";
  private final List<Object[]> medusaGazeRows = new ArrayList<>();
  private final Map<Integer, MedusaGaze> medusaGazes = new LinkedHashMap<>();

  private final class MedusaGaze {
    final Modifier mod;
    final int start = input.now, target, actor, source, targetMask, sourceMask, radius, kind;
    // Duplicate hero classes have no selected-hero path. Keep only the
    // unit's own sparse observations while this specific effect is live.
    final List<Integer> positions = new ArrayList<>();
    int lastX, lastY, lastMask = -1;

    MedusaGaze(Modifier mod, int target, int actor, String ability, int kind) {
      this.mod = mod;
      this.target = target;
      this.actor = actor;
      source = journal.key(ability);
      this.kind = kind;
      targetMask = input.mask(input.entity(mod.parent()));
      sourceMask = input.mask(input.entity(mod.caster()));
      radius = kind == 0 ? 1200 + HeroMedusaDefinition.INSTANCE.areaBonus(traits, mod.caster()) : 0;
    }

    void sample() throws IOException {
      if (kind != 2) return;
      Entity e = input.entity(mod.parent());
      Point p = position(e);
      int mask = input.mask(e), x = x(p), y = y(p);
      if (lastX == x && lastY == y && lastMask == mask) return;
      journal.point();
      positions.add(input.now);
      positions.add(x);
      positions.add(y);
      positions.add(mask);
      lastX = x;
      lastY = y;
      lastMask = mask;
    }

    void finish(int end) throws IOException {
      if (end > start && (kind != 2 || !positions.isEmpty()))
        journal.add(
            medusaGazeRows,
            start,
            end,
            kind,
            target,
            actor,
            mod.parent(),
            mod.caster(),
            mod.serial(),
            source,
            mod.duration(),
            targetMask,
            sourceMask,
            radius,
            positions);
    }
  }

  private void updateMedusaGaze() throws IOException {
    for (var it = medusaGazes.values().iterator(); it.hasNext(); ) {
      MedusaGaze mark = it.next();
      if (tablesIn.endedMods.contains(mark.mod.serial()) || endedUnit(mark.mod.parent())) {
        mark.finish(input.now);
        it.remove();
      } else mark.sample();
    }
    for (Modifier m : tablesIn.pendingMods) {
      if ((!GAZE_SELF.equals(m.name()) && !GAZE_STONE.equals(m.name()))
          || tablesIn.endedMods.contains(m.serial())
          || endedUnit(m.parent())) continue;
      String ability = medusaShardStone(m) ? COLD_BLOODED : input.spell(input.entity(m.ability()));
      int actor = input.slot(m.caster()), target = input.slot(m.parent());
      boolean self = GAZE_SELF.equals(m.name());
      if (actor < 0
          || !"medusa".equals(game.heroName(actor))
          || !(GAZE.equals(ability) || !self && COLD_BLOODED.equals(ability))
          || !rules.enabled(ability)
          || self != (m.parent() == m.caster())) continue;
      int kind = self ? 0 : 1;
      if (target < 0) {
        Entity parent = input.entity(m.parent());
        if (!"meepo".equals(game.unitName(parent))) continue;
        target = input.ownerSlot(parent);
        if (target < 0 || !"meepo".equals(game.heroName(target))) continue;
        kind = 2;
      }
      MedusaGaze mark = new MedusaGaze(m, target, actor, ability, kind);
      if (medusaGazes.putIfAbsent(m.serial(), mark) == null) mark.sample();
    }
  }

  private static final String MEDUSA_SNAKE = "medusa_mystic_snake",
      MEDUSA_COUNTER = "medusa_cold_blooded";
  private static final String MEDUSA_STONE = "modifier_medusa_stone_gaze_stone";

  private final class SnakeSequence {
    final Cast activeCast;
    final int owner, slot;
    final List<Tracking> legs = new ArrayList<>();
    boolean confirmed;

    SnakeSequence(Cast cast, int owner, int slot, boolean confirmed) {
      activeCast = cast;
      this.owner = owner;
      this.slot = slot;
      this.confirmed = confirmed;
    }

    String key() {
      return activeCast == null && confirmed ? MEDUSA_COUNTER : MEDUSA_SNAKE;
    }

    void confirm() {
      if (activeCast != null || confirmed) return;
      confirmed = true;
      for (Tracking t : legs) {
        t.name = journal.key(MEDUSA_COUNTER);
        if (t.emitted != null) t.emitted[2] = t.name;
      }
    }
  }

  private record SnakeHop(Tracking track, SnakeSequence sequence) {}

  private record SnakeArrival(SnakeHop previous, SnakeSequence sequence) {}

  private final List<SnakeHop> snakeHops = new ArrayList<>();

  private static boolean returningSnake(Launch l) {
    return l.resource().endsWith("_return");
  }

  private boolean snakeParticle(Launch l) {
    return !l.attack()
        && l.resource().startsWith("medusa_")
        && (l.resource().endsWith("_projectile") || l.resource().endsWith("_projectile_return"));
  }

  private boolean counterLink(SnakeHop h, Launch next) {
    Launch before = h.track.launch;
    // A retarget packet has the same launch speed; a real hit then
    // returns with one speed step. Full endpoint handles are mandatory.
    return before.ability() == next.ability()
        && before.target() == next.source()
        && (returningSnake(next)
            ? next.target() == h.sequence.owner && next.speed() == before.speed() + 200
            : next.target() != h.sequence.owner && next.speed() == before.speed());
  }

  private boolean directSnakeTrigger(Launch l) {
    for (Cast c : castIndex.recent)
      if (c.source() == l.target()
          && c.target() == l.source()
          && c.time() <= input.now + 70
          && c.time() >= input.now - 3500
          && good(c.ability())) return true;
    return false;
  }

  private boolean medusaShardStone(Modifier m) {
    if (!MEDUSA_STONE.equals(m.name()) || m.duration() < 1 || m.duration() > 1000) return false;
    // Retained ActiveModifiers prove actual impact, not position or a
    // guessed countdown. A same-packet return distinguishes this from
    // the identical modifier emitted by the normal ultimate.
    SnakeHop proof = null;
    for (SnakeHop h : snakeHops) {
      if (h.sequence.activeCast != null
          || h.sequence.owner != m.caster()
          || h.track.launch.target() != m.parent()
          || input.now - h.track.from > 3500) continue;
      for (Launch next : launchData.launches)
        if (snakeParticle(next) && returningSnake(next) && counterLink(h, next)) {
          if (proof != null) return false;
          proof = h;
        }
    }
    if (proof == null) return false;
    proof.sequence.confirm();
    return true;
  }

  private SnakeArrival medusaSnake(Launch l, String k) {
    if (!MEDUSA_SNAKE.equals(k) || !rules.enabled(k) || l.attack()) return null;
    int j = input.slot(l.source());
    if (j >= 0 && input.sameSource("medusa", input.entity(l.source()))) {
      int owner = l.source();
      if (returningSnake(l)) return null;
      // Match an active cast on the same button. An automatic
      // projectile uses that button too, but produces no active cast.
      Cast c = castIndex.closest(k, owner, l.ability(), 70);
      if (c != null
          && Math.abs(c.time() - input.now) <= 70
          && c.ability() == l.ability()
          && (!good(c.target()) || c.target() == l.target()))
        return new SnakeArrival(null, new SnakeSequence(c, owner, j, false));
      if (!rules.enabled(MEDUSA_COUNTER)
          || !snakeParticle(l)
          || integer(n(input.entity(l.target()), "m_iTeamNum"), 0)
              == integer(n(input.entity(owner), "m_iTeamNum"), 0)
          || !game.hasUpgrade(owner, false)) return null;
      return new SnakeArrival(null, new SnakeSequence(null, owner, j, directSnakeTrigger(l)));
    }
    SnakeHop prior = null;
    for (SnakeHop h : snakeHops) {
      Launch before = h.track.launch;
      if (before.ability() != l.ability() || before.target() != l.source()) continue;
      if (h.sequence.activeCast == null) {
        if (!snakeParticle(l) || !counterLink(h, l)) continue;
      } else if (l.speed() != before.speed() + 200
          || returningSnake(l) != (l.target() == h.sequence.owner)) continue;
      if (prior != null) return null;
      prior = h;
    }
    return prior == null ? null : new SnakeArrival(prior, prior.sequence);
  }

  private void reset() {
    medusaGazes.clear();
  }

  private void beforeStates(int tick) throws IOException {
    updateMedusaGaze();
  }

  private void particleRemoved(int id) throws IOException {
    graspLand(id);
  }

  private void beforeParticles(int tick) throws IOException {
    graspRings.values().removeIf(ring -> input.now > ring.expected + 120);
  }

  private void earlyStatuses(Map<String, Object> out) throws IOException {
    for (MedusaGaze mark : medusaGazes.values()) mark.finish(input.now + 1);
  }

  private void unitRows(Map<String, Object> out) throws IOException {
    if (!medusaGazeRows.isEmpty()) out.put("medusaGaze", medusaGazeRows);
  }

  private boolean consume(Modifier m, int tick, int j) throws IOException {
    boolean graspRoot = false;
    if (m.name().equals("modifier_" + GORGON + "_root")
        && !m.isAura()
        && rules.enabled(GORGON)
        && GORGON.equals(input.spell(input.entity(m.ability())))) {
      int sourceSlot = input.slot(m.caster());
      graspRoot = sourceSlot >= 0 && "medusa".equals(game.heroName(sourceSlot));
      // Non-selected entities may share the same combat log name.
      if (graspRoot) journal.note("gorgonRootEvidence");
    }
    return false;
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
    boolean graspRoot = false;
    if (m.name().equals("modifier_" + GORGON + "_root")
        && !m.isAura()
        && rules.enabled(GORGON)
        && GORGON.equals(input.spell(input.entity(m.ability())))) {
      int sourceSlot = input.slot(m.caster());
      graspRoot = sourceSlot >= 0 && "medusa".equals(game.heroName(sourceSlot));
      // Non-selected entities may share the same combat log name.

    }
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
      if (graspRoot) {
        row = Arrays.copyOf(row, 13);
        row[12] = input.mask(input.entity(m.parent())) & input.mask(input.entity(m.caster()));
      }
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
    Area z = areaRows.begin(c, m.parent(), serial, start, m.duration(), position(parent), evidence);
    areaRows.active.put(m.parent(), z);
  }

  private void afterUpdate() throws IOException {
    snakeHops.removeIf(h -> input.now - h.track.from > 3500);
    for (Modifier m : tablesIn.pendingMods) if (MEDUSA_STONE.equals(m.name())) medusaShardStone(m);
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
    SnakeArrival snake = null;
    if (!l.attack()) {
      String bounce =
          l.origin() != null && l.source() == 0 && l.ability() == 0
              ? rules.talentFlight(l.resource(), l.speed(), castIndex.talents.values())
              : null;
      snake = medusaSnake(l, k);
      if (snake != null) {
        c = snake.sequence.activeCast;
        k = snake.sequence.key();
        actor = snake.sequence.slot;
      } else if (bounce != null) {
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
    if (snake != null) {
      if (snake.previous != null) {
        Tracking old = snake.previous.track;
        travel.tracking.remove(old.launch.id(), old);
        old.nativeArrival(p, input.mask(source));
        snakeHops.remove(snake.previous);
      }
      if (snake.sequence.activeCast == null) snake.sequence.legs.add(track);
      if (!returningSnake(l) && snakeHops.size() < 32)
        snakeHops.add(new SnakeHop(track, snake.sequence));
    }
  }

  private final class Flight extends Tracking {
    Flight(Launch m, Point p, int j, int k, int cast, int id, int vis) throws IOException {
      this(m, p, j, k, cast, id, vis, HeroMedusaEvents.this.input.now);
    }

    Flight(Launch m, Point p, int j, int k, int cast, int id, int vis, int at) throws IOException {
      super(game.profile, "medusa", journal, m, p, j, k, cast, id, vis, at);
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
      if (i == 2 && (GORGON_TELL.equals(p.name) || GORGON.equals(p.name))) {
        data(p).graspDelay = v.getX();
        if (GORGON.equals(p.name)) data(p).graspRadius = v.getY();
      }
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

  private void particleStart(int id, Particle p) throws IOException {
    if (GORGON_TELL.equals(p.name)) {
      graspRing(id, p);
      return;
    }
    if (GORGON.equals(p.name)) return;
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
    if (p.dirty || !p.used && GORGON_TELL.equals(p.name)) particleStart(id, p);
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
