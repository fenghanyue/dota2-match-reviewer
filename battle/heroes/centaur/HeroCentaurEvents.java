package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;

/** Match-local evidence and event handlers for centaur. */
final class HeroCentaurEvents {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattleCastIndex castIndex;
  private final BattleStatusInput tablesIn;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleParticles effects;
  private final BattleRegions areaRows;
  private final BattleIntervals intervals;
  private final BattleLinkIndex beams;
  private final BattleAttributes traits;

  static void install(BattleRegistry registry) {
    new HeroCentaurEvents(registry);
  }

  private HeroCentaurEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    castIndex = registry.require(BattleCastIndex.class);
    tablesIn = registry.require(BattleStatusInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    effects = registry.require(BattleParticles.class);
    areaRows = registry.require(BattleRegions.class);
    intervals = registry.require(BattleIntervals.class);
    beams = registry.require(BattleLinkIndex.class);
    traits = registry.require(BattleAttributes.class);
    registry.require(BattleCycle.class).reset.on("centaur", 0, this::reset);
    registry.require(BattleObjectEvents.class).beforeStates.on("centaur", 120, this::beforeStates);
    registry
        .require(BattleCompletion.class)
        .beforeConnections
        .on("centaur", 70, this::beforeConnections);
    registry.require(BattleCompletion.class).diagnostic.on("centaur", 40, this::diagnostic);
    registry.require(BattleModifierEvents.class).consume.on("centaur", 410, this::consume);
  }

  private static final String CENTAUR_STOMP = "centaur_hoof_stomp",
      CENTAUR_STAMPEDE = "centaur_stampede",
      CENTAUR_HORSE = "centaur_work_horse",
      CENTAUR_MOUNT = "centaur_mount",
      STOMP_WINDUP = "modifier_" + CENTAUR_STOMP + "_windup",
      STOMP_IMPACT = "centaur_warstomp",
      STAMPEDE_BUFF = "modifier_" + CENTAUR_STAMPEDE,
      HORSE_BUFF = "modifier_centaur_hitched_into_cart",
      MOUNT_BUFF = "modifier_centaur_mounted";

  private record CentaurMark(Modifier mod, Object[] row) {}

  private final Map<Integer, CentaurMark> centaurMarks = new LinkedHashMap<>();
  private final Map<Integer, Area> stompWarnings = new LinkedHashMap<>();
  private final Map<Integer, Endpoint> centaurPassengers = new LinkedHashMap<>();

  private boolean centaur(int handle) {
    int actor = input.slot(handle);
    return actor >= 0 && "centaur".equals(game.heroName(actor));
  }

  private boolean centaurModifier(Modifier m, int target, int tick) throws IOException {
    if (m.isAura()
        || !switch (m.name()) {
          case STOMP_WINDUP, "modifier_stunned", STAMPEDE_BUFF, HORSE_BUFF, MOUNT_BUFF -> true;
          default -> false;
        }
        || !centaur(m.caster())) return false;
    String ability = input.spell(input.entity(m.ability()));
    if (ability == null || !rules.enabled(ability)) return false;
    if (STOMP_WINDUP.equals(m.name()) && CENTAUR_STOMP.equals(ability)) {
      if (m.parent() != m.caster() || target < 0 || endedUnit(m.parent())) return true;
      Cast cast = castIndex.byAbility.get(m.ability());
      Point origin = position(input.entity(m.parent()));
      if (cast == null
          || cast.source() != m.caster()
          || !CENTAUR_STOMP.equals(cast.key())
          || Math.abs(input.now - cast.time()) > 70
          || origin == null) return true;
      Area z =
          areaRows.begin(
              cast,
              m.parent(),
              m.serial(),
              Math.max(input.now, cast.time()),
              m.duration(),
              origin,
              BattleRules.ENTITY | BattleRules.SPECIAL | BattleRules.SIZE | BattleRules.WARNING);
      z.radius = z.expected = 325 + HeroCentaurDefinition.INSTANCE.areaBonus(traits, m.caster());
      z.activated = z.from + Math.max(0, m.duration());
      z.firstMask = z.lastMask = input.mask(input.entity(m.parent()));
      z.lastX = origin.ix();
      z.lastY = origin.iy();
      stompWarnings.put(m.serial(), z);
      journal.note("centaurWindups");
      return true;
    }
    boolean stomp = CENTAUR_STOMP.equals(ability) && "modifier_stunned".equals(m.name());
    boolean stampede = STAMPEDE_BUFF.equals(m.name()) && CENTAUR_STAMPEDE.equals(ability);
    boolean horse =
        HORSE_BUFF.equals(m.name()) && CENTAUR_HORSE.equals(ability) && m.parent() == m.caster();
    boolean passenger = MOUNT_BUFF.equals(m.name()) && CENTAUR_MOUNT.equals(ability);
    if (!stomp && !stampede && !horse && !passenger) return false;
    if (target < 0 || endedUnit(m.parent()) || (stomp || passenger) && m.parent() == m.caster())
      return true;
    Entity rider = input.entity(m.parent()), source = input.entity(m.caster());
    boolean ally = integer(n(rider, "m_iTeamNum"), 0) == integer(n(source, "m_iTeamNum"), -1);
    if (ally == stomp) return true;
    if (stampede) {
      Cast cast = castIndex.byAbility.get(m.ability());
      if (cast == null
          || cast.source() != m.caster()
          || !CENTAUR_STAMPEDE.equals(cast.key())
          || Math.abs(input.now - cast.time()) > 100)
        return true; // Work Horse's personal application is not a team cast.
    }
    if (passenger) {
      Cast cast = castIndex.byAbility.get(m.ability());
      // A confirmed allied passenger modifier binds the full entity, a
      // cast click or coincident motion alone can never make a ride.
      if (cast == null
          || !CENTAUR_MOUNT.equals(cast.key())
          || cast.source() != m.caster()
          || Math.abs(input.now - cast.time()) > 1000
          || good(cast.target()) && cast.target() != m.parent()
          || !activeCentaurCart(m.caster())) return true;
      Endpoint link = new Endpoint(cast, m.serial());
      link.attach(tick, m.parent(), m.serial());
      centaurPassengers.put(m.serial(), link);
    }
    Object[] row =
        a(
            input.now,
            target,
            journal.key(m.name()),
            input.slot(m.caster()),
            m.aura(),
            m.serial(),
            m.parent(),
            m.caster(),
            journal.key(ability),
            -1,
            m.duration(),
            m.ability(),
            input.mask(rider) & input.mask(source));
    journal.add(journal.links, row);
    intervals.heroEffects.put(m.serial(), row);
    centaurMarks.put(m.serial(), new CentaurMark(m, row));
    return true;
  }

  private boolean activeCentaurCart(int source) {
    for (CentaurMark mark : centaurMarks.values()) {
      Modifier m = mark.mod;
      if (m.parent() == source
          && m.caster() == source
          && HORSE_BUFF.equals(m.name())
          && !tablesIn.endedMods.contains(m.serial())) return true;
    }
    return false;
  }

  private void updateCentaur() throws IOException {
    // A successfully finished Stomp, even a miss, has a native impact
    // particle. An expired/interrupted windup alone proves no impact.
    if (!stompWarnings.isEmpty())
      for (Particle p : effects.particles.values()) {
        if (p.used
            || p.age > 2
            || !STOMP_IMPACT.equals(p.name)
            || !centaur(p.owner)
            || p.owner != p.caster) continue;
        for (Area z : stompWarnings.values()) {
          if (z.parent != p.owner
              || !tablesIn.endedMods.contains(z.serial)
              || p.created < z.from
              || input.now - z.from > 700) continue;
          Point at = position(input.entity(z.parent));
          if (at == null) break;
          int measured = Math.round(p.rx),
              radius = measured >= 325 && measured <= 1600 && p.rx == p.ry ? measured : z.radius;
          int evidence =
              BattleRules.ENTITY
                  | BattleRules.PARTICLE
                  | BattleRules.SPECIAL
                  | BattleRules.SIZE
                  | BattleRules.INSTANT;
          journal.add(
              journal.regions,
              input.now,
              input.now,
              z.cast.id(),
              z.parent,
              at.x(),
              at.y(),
              radius,
              0,
              input.mask(input.entity(z.parent)),
              evidence,
              input.now,
              List.of(),
              List.of(),
              0,
              input.now,
              z.serial,
              0,
              0,
              input.now,
              -1,
              measured,
              z.expected,
              input.now,
              input.now,
              -1);
          p.used = true;
          journal.note("centaurStomps");
          break;
        }
      }
    for (var it = stompWarnings.values().iterator(); it.hasNext(); ) {
      Area z = it.next();
      if (tablesIn.endedMods.contains(z.serial) || endedUnit(z.parent)) {
        z.activated = input.now;
        z.finish(input.now);
        it.remove();
      } else z.sample();
    }
    for (var it = centaurMarks.entrySet().iterator(); it.hasNext(); ) {
      var e = it.next();
      Modifier m = e.getValue().mod;
      Endpoint link = centaurPassengers.get(m.serial());
      if (!tablesIn.endedMods.contains(m.serial())
          && !endedUnit(m.parent())
          && (link == null || !endedUnit(m.caster()) && activeCentaurCart(m.caster()))) continue;
      Object[] row = intervals.heroEffects.remove(m.serial());
      if (row != null) row[9] = input.now;
      if (link != null) {
        link.close(input.now, false);
        centaurPassengers.remove(m.serial());
      }
      it.remove();
    }
  }

  private void reset() {
    centaurMarks.clear();
    stompWarnings.clear();
    centaurPassengers.clear();
  }

  private void beforeStates(int tick) throws IOException {
    updateCentaur();
  }

  private void beforeConnections(Map<String, Object> out) throws IOException {
    for (Area z : stompWarnings.values()) {
      z.evidence |= BattleRules.CLIPPED;
      z.finish(input.now + 1);
    }
    for (Endpoint passenger : centaurPassengers.values()) passenger.close(input.now + 1, true);
    for (CentaurMark mark : centaurMarks.values()) mark.row[9] = input.now + 1;
  }

  private void diagnostic(Map<String, Object> audit) throws IOException {
    if (game.heroNames().contains("centaur")
        && (rules.enabled(CENTAUR_STOMP)
            || rules.enabled(CENTAUR_STAMPEDE)
            || rules.enabled(CENTAUR_HORSE))) audit.put("centaurEvidence", 1);
  }

  private boolean consume(Modifier m, int tick, int j) throws IOException {
    return centaurModifier(m, j, tick);
  }

  private final class Endpoint {
    final Cast cast;
    final int serial;
    int target, recipient, started, tick, targetSlot, marker;

    Endpoint(Cast c, int serial) {
      cast = c;
      this.serial = serial;
    }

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
      }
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
  }

  private boolean endedUnit(int h) {
    return tablesIn.deleted.contains(h) || integer(n(input.entity(h), "m_iHealth"), 0) <= 0;
  }
}
