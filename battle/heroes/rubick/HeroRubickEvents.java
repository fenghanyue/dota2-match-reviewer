package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleFlightIndex.Tracking;
import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.wire.dota.common.proto.DOTAModifiers.CDOTAModifierBuffTableEntry;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;
import skadistats.clarity.wire.shared.demo.proto.DemoUserMessages.CUserMsg_ParticleManager;

/** Match-local evidence and event handlers for rubick. */
final class HeroRubickEvents {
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
  private final BattleLaunchEvents flying;

  static void install(BattleRegistry registry) {
    new HeroRubickEvents(registry);
  }

  private HeroRubickEvents(BattleRegistry registry) {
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
    flying = registry.require(BattleLaunchEvents.class);
    registry.require(BattleActors.class).observedCopy.on("rubick", this::stolenCast);
    registry.require(BattleAttributes.class).casterBonus.on("rubick", this::casterBonus);
    registry.require(BattleCycle.class).reset.on("rubick", 0, this::reset);
    registry.require(BattleObjectEvents.class).beforeUnits.on("rubick", 40, this::beforeUnits);
    registry
        .require(BattleCompletion.class)
        .beforeConnections
        .on("rubick", 50, this::beforeConnections);
    registry.require(BattleTableEvents.class).raw.on("rubick", this::raw);
    registry.require(BattleLaunchEvents.class).launch.on("rubick", this::launch);
    registry.require(BattleParticleEvents.class).control.on("rubick", this::control);
    registry.require(BattleParticleEvents.class).advance.on("rubick", this::advanceParticle);
  }

  // Version 7.42. Rubick's permanent kill stacks and temporary
  // visible-cast stacks are distinct modifier entries. Re-read the active
  // counts when the effect appears. Never use end-of-game inventory.
  private final Map<Integer, int[]> curiosity = new HashMap<>();

  // Keep the identity recorded at release: a stolen button can be
  // replaced before a projectile, area or motion finishes.
  private boolean stolenCast(Cast c) {
    return c != null
        && c.slot() >= 0
        && (c.flags() & (1 | 32)) == 1
        && good(c.source())
        && good(c.ability())
        && "rubick".equals(game.heroName(c.slot()));
  }

  private static final String LIFT = "rubick_telekinesis",
      LAND = LIFT + "_land",
      FADE_BOLT = "rubick_fade_bolt",
      STEAL = "rubick_spell_steal",
      LIFT_MOD = "modifier_" + LIFT;
  private final Map<Integer, Area> lifts = new LinkedHashMap<>();
  private final List<Object[]> fadeBolts = new ArrayList<>(), spellSteals = new ArrayList<>();

  private record Bounce(Cast cast, int target, int at) {}

  private final List<Bounce> boltHeads = new ArrayList<>();

  private record Theft(Cast cast, int flight, int first, int second) {}

  private final Map<Integer, Theft> returningSpells = new HashMap<>();

  // The land buttons can be pressed several times. The marker supplies a
  // direction and a revised throw clock, never the actual impact position.
  private void updateLifts(int tick) throws IOException {
    for (var it = lifts.values().iterator(); it.hasNext(); ) {
      Area lift = it.next();
      Cast c = lift.cast;
      int target = input.slot(lift.parent);
      Particle landed = null;
      for (Particle p : effects.particles.values()) {
        if (p.age != 0 || p.caster != c.source() || p.origin == null) continue;
        if (LAND.equals(p.name) && p.binding == lift.parent) landed = p;
        if (!(LIFT + "_marker").equals(p.name) || p.rx <= 0 || p.rx > 3) continue;
        Cast direction =
            castIndex.closest(
                c.source() == lift.parent ? LAND + "_self" : LAND, c.source(), 0, 120);
        if (direction == null || direction.tick() != tick || direction.time() < c.time()) continue;
        journal.point();
        lift.waves.add(direction.time());
        lift.waves.add(p.origin.ix());
        lift.waves.add(p.origin.iy());
        lift.waves.add(millis(p.rx));
      }
      if (!tablesIn.endedMods.contains(lift.serial)
          && !tablesIn.deleted.contains(lift.parent)
          && landed == null) {
        lift.sample();
        continue;
      }
      int stop = statusTime(tick, target, c.slot(), LIFT_MOD, false, input.now);
      if (target < 0 && landed != null)
        for (Modifier m : tablesIn.pendingMods) {
          if (m.ability() == c.ability()
              && m.caster() == c.source()
              && "modifier_stunned".equals(m.name())
              && input.slot(m.parent()) >= 0) {
            stop = statusTime(tick, input.slot(m.parent()), c.slot(), m.name(), true, input.now);
            break;
          }
        }
      lift.finish(stop);
      it.remove();
      if (landed == null || stop <= lift.from || c.level() < 1 || c.level() > 4) continue;
      Point q = landed.origin;
      int radius = 275 + c.level() * 25 + traits.areaBonus(c);
      journal.add(
          journal.regions,
          stop,
          stop,
          c.id(),
          lift.parent,
          q.x(),
          q.y(),
          radius,
          0,
          input.mask(input.entity(lift.parent)),
          BattleRules.ENTITY | BattleRules.PARTICLE | BattleRules.SPECIAL | BattleRules.INSTANT,
          stop,
          List.of(),
          List.of(),
          0,
          stop,
          lift.serial);
    }
  }

  // The first bolt binds both endpoints. Each subsequent particle binds
  // only CP1; CP0 supplies its measured launch position. Match exactly one
  // live chain, never interpolate over a missing bounce or a second cast.
  private void fadeBolt(Particle p, int tick) throws IOException {
    boolean first = (FADE_BOLT + "_head").equals(p.name);
    if (p.age != 0 || !good(p.victim) || !good(p.caster) || !rules.enabled(FADE_BOLT)) return;
    int previous = p.binding;
    Cast c;
    if (first) {
      c = castIndex.closest(FADE_BOLT, p.caster, 0, 120);
      if (c == null || c.tick() != tick || c.slot() < 0 || c.source() != previous) return;
    } else {
      if (p.owner != p.victim || p.origin == null) return;
      Bounce prior = null;
      for (Bounce b : boltHeads) {
        if (b.cast.source() != p.caster
            || input.now - b.at < 150
            || input.now - b.at > 350
            || b.target == p.victim) continue;
        if (prior != null) {
          journal.note("ambiguousFadeBolt");
          return;
        }
        prior = b;
      }
      if (prior == null) {
        journal.note("unmatchedFadeBolt");
        return;
      }
      c = prior.cast;
      previous = prior.target;
      boltHeads.remove(prior);
    }
    boltHeads.add(new Bounce(c, p.victim, input.now));
    if (p.origin == null || p.end == null || previous == p.victim) return;
    int at =
        first
            ? c.time()
            : statusTime(
                tick,
                input.slot(p.victim),
                c.slot(),
                "modifier_" + FADE_BOLT + "_debuff",
                true,
                input.now);
    journal.add(
        fadeBolts,
        Math.max(at, c.time()),
        c.id(),
        previous,
        p.victim,
        input.slot(previous),
        input.slot(p.victim),
        p.origin.ix(),
        p.origin.iy(),
        p.end.ix(),
        p.end.iy(),
        input.mask(input.entity(previous)),
        input.mask(input.entity(p.victim)));
  }

  // Slot 3 receives the new spell. With Scepter slot 4 may receive
  // the previous spell; optional companion buttons can change as well.
  private int stolenSlot(Entity unit, int i) {
    return handle(game.reference(unit, "m_vecAbilities." + SHORT[i]));
  }

  private void spellReceived(Modifier m, int tick) throws IOException {
    Theft theft = returningSpells.get(m.ability());
    if (theft == null
        || m.caster() != m.parent()
        || m.parent() != theft.cast.source()
        || m.serial() <= 0
        || m.duration() <= 0
        || m.isAura()
        || tablesIn.endedMods.contains(m.serial())) return;
    Entity owner = input.entity(m.parent());
    int primary = stolenSlot(owner, 3);
    Entity button = input.entity(primary);
    String k = input.spell(button);
    if (!good(primary)
        || k == null
        || k.startsWith("rubick_")
        || k.startsWith("item_")
        || !Boolean.TRUE.equals(p(button, "m_bStolen"))
        || Boolean.TRUE.equals(p(button, "m_bHidden"))
        || integer(n(button, "m_iLevel"), 0) <= 0
        || integer(n(owner, "m_iHealth"), 0) <= 0
        || primary == theft.first
        || primary == theft.second) return;
    Cast c = theft.cast;
    int at = statusTime(tick, c.slot(), c.slot(), m.name(), true, input.now);
    if (at < c.time() || at - c.time() > 5000 || journal.key(k) < 0) return;
    journal.add(spellSteals, at, c.id(), journal.key(k), primary, m.serial(), theft.flight);
    returningSpells.remove(m.ability());
  }

  private void rubickPacket(int tick) throws IOException {
    if (!boltHeads.isEmpty()) boltHeads.removeIf(b -> input.now - b.at > 350);
    if (!returningSpells.isEmpty())
      returningSpells.values().removeIf(s -> input.now - s.cast.time() > 5000);
    for (Launch l : launchData.launches) {
      if (l.attack() || !good(l.ability()) || !good(l.source())) continue;
      Cast c = castIndex.byAbility.get(l.ability());
      if (c == null
          || !STEAL.equals(c.key())
          || c.tick() != tick
          || c.target() != l.source()
          || c.source() != l.target()
          || c.slot() < 0
          || !"rubick".equals(game.heroName(c.slot()))
          || !rules.enabled(STEAL)) continue;
      Entity r = input.entity(c.source());
      returningSpells.put(l.ability(), new Theft(c, l.id(), stolenSlot(r, 3), stolenSlot(r, 4)));
    }
    for (Modifier m : tablesIn.pendingMods) {
      if (("modifier_" + STEAL).equals(m.name())) spellReceived(m, tick);
      if (!LIFT_MOD.equals(m.name()) || m.isAura() || m.serial() <= 0 || !rules.enabled(LIFT))
        continue;
      Cast c = castIndex.byAbility.get(m.ability());
      if (c == null
          || c.tick() != tick
          || c.source() != m.caster()
          || c.slot() < 0
          || !LIFT.equals(c.key())) continue;
      lifts.put(
          m.serial(),
          areaRows.begin(
              c,
              m.parent(),
              m.serial(),
              c.time(),
              m.duration(),
              position(input.entity(m.parent())),
              BattleRules.ENTITY | BattleRules.SPECIAL));
    }
    if (!lifts.isEmpty()) updateLifts(tick);
  }

  private int casterBonus(Entity unit, int source) {
    int bonus = 0;
    int[] stacks = curiosity.get(source);
    if (stacks != null && "rubick".equals(game.unitName(unit))) {
      int level = integer(n(unit, "m_iCurrentLevel"), 0);
      bonus +=
          BattleProviders.definition("rubick")
              .stacks(level + stacks[0] + stacks[1], castIndex.talents.get(source));
    }
    return bonus;
  }

  private void reset() {
    lifts.clear();
    boltHeads.clear();
    returningSpells.clear();
    curiosity.clear();
  }

  private void beforeUnits(int tick) throws IOException {
    rubickPacket(tick);
  }

  private void beforeConnections(Map<String, Object> out) throws IOException {
    if (!fadeBolts.isEmpty()) out.put("fadeBolts", fadeBolts);
    if (!spellSteals.isEmpty()) out.put("spellSteals", spellSteals);
    for (Area z : lifts.values()) {
      z.evidence |= BattleRules.CLIPPED;
      z.finish(input.now + 1);
    }
  }

  private void raw(String k, CDOTAModifierBuffTableEntry entry) {
    if (entry != null
        && ("modifier_rubick_curiosity".equals(k)
            || "modifier_rubick_curiosity_from_heroes_tracker".equals(k))) {
      int[] stacks = curiosity.computeIfAbsent(entry.getParent(), h -> new int[2]);
      stacks[k.endsWith("_tracker") ? 1 : 0] = entry.getStackCount();
    }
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
      } else if (STEAL.equals(k) && rules.enabled(STEAL)) {
        // This tracking shot flies from the victim back to Rubick.
        Cast request = castIndex.byAbility.get(l.ability());
        if (request != null
            && request.source() == l.target()
            && request.target() == l.source()
            && request.tick() == input.packetTick
            && STEAL.equals(request.key())) {
          c = request;
          actor = request.slot();
        }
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
  }

  private final class Flight extends Tracking {
    Flight(Launch m, Point p, int j, int k, int cast, int id, int vis) throws IOException {
      this(m, p, j, k, cast, id, vis, HeroRubickEvents.this.input.now);
    }

    Flight(Launch m, Point p, int j, int k, int cast, int id, int vis, int at) throws IOException {
      super(game.profile, "rubick", journal, m, p, j, k, cast, id, vis, at);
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
      if (i == 1 && (LIFT + "_marker").equals(p.name)) p.rx = v.getX();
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
        if ((FADE_BOLT.equals(p.name) || (FADE_BOLT + "_head").equals(p.name))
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
    if (FADE_BOLT.equals(p.name) || (FADE_BOLT + "_head").equals(p.name)) fadeBolt(p, tick);
    if (effects.endedParticles.contains(id)) {
      return true;
    }
    if (p.dirty) particleStart(id, p);
    p.dirty = false;
    return p.used || ++p.age > 3;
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
