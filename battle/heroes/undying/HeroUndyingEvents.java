package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;

/** Match-local evidence and event handlers for undying. */
final class HeroUndyingEvents {
  private static final int ORDER_TICKS = 90;
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattleCommands commands;
  private final BattleCombatLog logbook;
  private final BattleCastIndex castIndex;
  private final BattleStatusInput tablesIn;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleParticles effects;
  private final BattleRegions areaRows;
  private final BattleIntervals intervals;
  private final BattleMarkers markers;
  private final BattleAttributes traits;
  private final BattleHitEvents damageIn;
  private final BattleParticleEvents particlesIn;

  static void install(BattleRegistry registry) {
    new HeroUndyingEvents(registry);
  }

  private HeroUndyingEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    commands = registry.require(BattleCommands.class);
    logbook = registry.require(BattleCombatLog.class);
    castIndex = registry.require(BattleCastIndex.class);
    tablesIn = registry.require(BattleStatusInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    effects = registry.require(BattleParticles.class);
    areaRows = registry.require(BattleRegions.class);
    intervals = registry.require(BattleIntervals.class);
    markers = registry.require(BattleMarkers.class);
    traits = registry.require(BattleAttributes.class);
    damageIn = registry.require(BattleHitEvents.class);
    particlesIn = registry.require(BattleParticleEvents.class);
    registry.require(BattleReleases.class).accepted.on("undying", this::accepted);
    registry.require(BattleRegions.class).register("undying", Region::new);
    registry
        .require(BattleObjectEvents.class)
        .beforeSampling
        .on("undying", 20, this::beforeSampling);
    registry.require(BattleCompletion.class).lastRows.on("undying", 20, this::lastRows);
    registry.require(BattleLogEvents.class).unitDamage.on("undying", this::unitDamage);
    registry.require(BattleLogEvents.class).healing.on("undying", this::healing);
    registry.require(BattleTableEvents.class).withoutAbility.on("undying", this::withoutAbility);
    registry.require(BattleModifierEvents.class).consume.on("undying", 260, this::consume);
    registry.require(BattleUnitEvents.class).spawn.on("undying", this::spawn);
    registry.require(BattleHitEvents.class).observed.on("undying", this::observed);
    registry.require(BattleParticleEvents.class).pulse.on("undying", this::pulse);
    registry.require(BattleParticleEvents.class).advance.on("undying", this::advanceParticle);
  }

  private static final String UD_TOMB = "undying_tombstone", UD_RIP = "undying_soul_rip";
  private static final String UD_BUNKER = "modifier_undying_tombstone_bunker";
  private static final int UD_RIP_HEAL = 32768;

  private static boolean bunkerModifier(String k) {
    return UD_BUNKER.equals(k) || (UD_BUNKER + "_friendly").equals(k);
  }

  private final List<Object[]> deathTombs = new ArrayList<>();

  // Only an active bunker modifier on a selected hero can hide that hero.
  // Require a direct tomb handle, or a unique ability/owner and co-located
  // tomb. Cooldown, orders and an ally standing nearby do not qualify.
  private void bunker(Modifier m) throws IOException {
    int target = input.slot(m.parent());
    if (target < 0 || tablesIn.endedMods.contains(m.serial()) || m.isAura()) return;
    Area found = null;
    Point p = position(input.entity(m.parent()));
    for (Area z : areaRows.active.values()) {
      if (!UD_TOMB.equals(z.cast.key())
          || z.cast.slot() < 0
          || tablesIn.deleted.contains(z.parent)
          || integer(n(input.entity(z.parent), "m_iTeamNum"), -1)
              != integer(n(input.entity(m.parent()), "m_iTeamNum"), -2)) continue;
      if (m.caster() != z.parent
          && handle(game.reference(input.entity(m.ability()), "m_hOwnerEntity")) != z.parent
          && (m.caster() != z.cast.source()
              || m.ability() != z.cast.ability()
              || p == null
              || z.center == null
              || p.distance(z.center) > 64)) continue;
      if (found != null) return;
      found = z;
    }
    if (found == null) return;
    Object[] row =
        a(
            input.now,
            target,
            journal.key(m.name()),
            found.cast.slot(),
            m.aura(),
            m.serial(),
            m.parent(),
            found.cast.source(),
            journal.key(UD_TOMB),
            -1,
            m.duration(),
            m.ability(),
            input.mask(input.entity(m.parent())),
            found.parent);
    journal.add(journal.links, row);
    intervals.heroEffects.put(m.serial(), row);
  }

  // The level 25 talent creates a real tombstone without a cast log.
  // Bind its HP modifier to a new tomb and the owner's death in that packet.
  // Reuse Area for its lifetime and visibility, never emit a fabricated cast.
  private boolean deathTomb(Modifier m, int tick) {
    int actor = input.slot(m.caster());
    if (actor < 0
        || !"undying".equals(game.heroName(actor))
        || m.duration() <= 0
        || !tablesIn.newUnits.contains(m.parent())
        || !castIndex
            .talents
            .getOrDefault(m.caster(), Set.of())
            .contains("special_bonus_unique_undying_3")
        || !UD_TOMB.equals(input.spell(input.entity(m.ability())))) return false;
    Entity tomb = input.entity(m.parent());
    if (handle(game.reference(tomb, "m_hOwnerEntity")) != m.caster()
        || !UD_TOMB.equals(rules.summon(game.unitName(tomb), input.definition(tomb)))) return false;
    Cast prior = castIndex.byAbility.get(m.ability());
    if (prior != null && prior.tick() == tick && prior.source() == m.caster()) return false;
    for (int i = journal.globals.size() - 1; i >= 0; i--) {
      Object[] r = journal.globals.get(i);
      if ((int) r[5] != tick) break;
      if ((int) r[1] != 0 || (int) r[2] != actor) continue;
      Cast source =
          new Cast(
              -1,
              (int) r[0],
              tick,
              UD_TOMB,
              actor,
              m.caster(),
              m.ability(),
              0,
              m.level(),
              0,
              0,
              null,
              0,
              null,
              null);
      areaRows.active.put(
          m.parent(),
          areaRows.begin(
              source,
              m.parent(),
              m.serial(),
              Math.max(source.time(), input.now),
              m.duration(),
              position(tomb),
              BattleRules.ENTITY | BattleRules.SUMMON));
      return true;
    }
    return false;
  }

  private boolean delayedDecay(Cast c, Particle p) {
    // A long walk can outlast the normal order window. Only corroborate
    // a fresh, caster-bound impact with the identical point and ability.
    if (!"undying_decay".equals(c.key())
        || !good(c.source())
        || !good(c.ability())
        || p.caster != c.source()
        || Math.abs(p.created - c.time()) > 70) return false;
    for (Order o : commands.orders)
      if (o.type() == 5
          && o.source() == c.source()
          && o.ability() == c.ability()
          && o.key().equals(c.key())
          && c.tick() - o.tick() > ORDER_TICKS
          && p.origin.equals(o.point())) return true;
    return false;
  }

  // Non-hero names are not unique. In a group of identical creeps we
  // cannot assign one of several siphon damage records to the ordered unit.
  private int ripUnit(Log l, int actor) {
    if (actor < 0 || l.target() == null || (l.flags() & 128) != 0) return 0;
    Cast c = castIndex.closest(UD_RIP, handle(game.hero(actor)), 0, 100);
    if (c == null
        || c.tick() != l.tick()
        || !good(c.target())
        || input.slot(c.target()) >= 0
        || !l.target().equals(c.targetName())
        || areaRows.active.containsKey(c.target())
            && UD_TOMB.equals(areaRows.active.get(c.target()).cast.key())) return 0;
    for (Log other : logbook.logs)
      if (other != l
          && l.tick() == other.tick()
          && l.type().equals(other.type())
          && UD_RIP.equals(other.name())
          && Objects.equals(l.actor(), other.actor())
          && l.target().equals(other.target())) return 0;
    return c.target();
  }

  private void accepted(Cast c, Log l, Entity unit, int target, Point at) throws IOException {
    int actor = c.slot();
    int time = c.time();
    if (UD_RIP.equals(c.key()) && actor >= 0 && target < 0 && at != null) {
      // Tombstones have no HEAL log. Compare only the same live entity
      // in the packet of a successful, target-confirmed Soul Rip.
      Area tomb = areaRows.active.get(c.target());
      if (tomb instanceof Region observed
          && UD_TOMB.equals(tomb.cast.key())
          && observed.tombHealth > 0) {
        int gain = integer(n(input.entity(c.target()), "m_iHealth"), 0) - observed.tombHealth;
        if (gain > 0)
          journal.add(
              journal.hits,
              time,
              journal.key(c.key()),
              actor,
              -1,
              c.mask() & input.mask(input.entity(c.target())),
              at.ix(),
              at.iy(),
              c.tick(),
              c.target(),
              gain,
              -1,
              -1,
              c.flags() | UD_RIP_HEAL,
              c.id());
      }
    }
  }

  private final class Region extends Area {
    private int tombHealth = -1;

    Region(Cast cast, int parent, int serial, int start, int duration, Point center, int flags) {
      super(
          game.profile, "undying", input.now, cast, parent, serial, start, duration, center, flags);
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
      if (UD_TOMB.equals(cast.key())) tombHealth = integer(n(parentEntity, "m_iHealth"), -1);
      Point p =
          (evidence & BattleRules.FOLLOW) != 0
              ? position(input.entity(cast.target()))
              : position(parentEntity);
      int vis = input.mask(parentEntity);
      if (p == null) return;
      append(journal, game, input.now, p, vis);
    }

    @Override
    void onEnd(int end, int castId) throws IOException {
      int packetEnd = end;
      if (center == null || end <= from || observed >= end) {
        journal.note("noAreaPosition");
        return;
      }
      if (cast.id() < 0 && UD_TOMB.equals(cast.key())) {
        trimAfter(changes, 4, end - 1);
        journal.add(
            deathTombs,
            from,
            end,
            cast.tick(),
            cast.slot(),
            parent,
            center.ix(),
            center.iy(),
            normal,
            firstMask,
            serial,
            changes);
        return;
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

  private void beforeSampling(int tick) throws IOException {
    for (Modifier m : tablesIn.pendingMods) if (bunkerModifier(m.name())) bunker(m);
  }

  private void lastRows(Map<String, Object> out) throws IOException {
    if (!deathTombs.isEmpty()) out.put("deathTombs", deathTombs);
  }

  private boolean unitDamage(String k, boolean realActor) {
    return UD_RIP.equals(k) && realActor;
  }

  private boolean healing(String k, boolean realTarget) {
    return UD_RIP.equals(k);
  }

  private boolean withoutAbility(String k) {
    return bunkerModifier(k);
  }

  private boolean consume(Modifier m, int tick, int j) throws IOException {
    if ("modifier_tombstone_hp".equals(m.name()) && deathTomb(m, tick)) return true;
    return false;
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

  private void observed(Log l) throws IOException {
    int target = l.realTarget() ? input.slot(l.target()) : -1;
    int actor = l.realActor() ? input.slot(l.actor()) : -1;
    if (actor < 0 && target < 0) return;
    // Never attach a damage tick to the most recent cast by
    // proximity alone. Keep the hit at the observed target.
    int victim =
        target >= 0
            ? handle(game.hero(target))
            : UD_RIP.equals(l.name()) ? ripUnit(l, actor) : damageIn.additionalTarget(l, actor);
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
          l.flags() | (UD_RIP.equals(l.name()) && l.type().equals("heal") ? UD_RIP_HEAL : 0),
          -1);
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
      if (!confirmedPoint(c, p.origin) && !delayedDecay(c, p)) continue;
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
