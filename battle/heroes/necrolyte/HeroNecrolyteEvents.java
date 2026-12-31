package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleFlightIndex.Tracking;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;

/** Match-local evidence and event handlers for necrolyte. */
final class HeroNecrolyteEvents {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattleCastIndex castIndex;
  private final BattleStatusInput tablesIn;
  private final BattleLaunchInput launchData;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleFlightIndex travel;
  private final BattleLaunchEvents flying;

  static void install(BattleRegistry registry) {
    new HeroNecrolyteEvents(registry);
  }

  private HeroNecrolyteEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    castIndex = registry.require(BattleCastIndex.class);
    tablesIn = registry.require(BattleStatusInput.class);
    launchData = registry.require(BattleLaunchInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    travel = registry.require(BattleFlightIndex.class);
    flying = registry.require(BattleLaunchEvents.class);
    registry.require(BattleLaunchEvents.class).launch.on("necrolyte", this::launch);
  }

  // Death Seeker emits a separate fan at the end of the missile. Its
  // secondary messages have positions, no ability. Require one ending
  // missile on this packet and a compatible endpoint on its exact ray.
  private Cast seekerAt(Point p) {
    Cast found = null;
    for (int id : launchData.stops) {
      Object[] row = travel.linear.get(id);
      if (row == null || (int) row[6] < 0) continue;
      Cast c = castIndex.byAbility.get((int) journal.casts.get((int) row[6])[6]);
      if (c == null || c.id() != (int) row[6] || !"necrolyte_death_seeker".equals(c.key()))
        continue;
      double dx = p.x() - (float) row[10], dy = p.y() - (float) row[11];
      double vx = (float) row[12], vy = (float) row[13], speed = Math.hypot(vx, vy);
      if (Math.abs(vx * dy - vy * dx) > speed * 2
          || Math.abs((dx * vx + dy * vy) / speed - speed * (input.now - (int) row[0]) / 1000)
              > speed * .1) continue;
      if (found != null) return null;
      found = c;
    }
    return found;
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
      } else if (k != null) c = castIndex.closest(k, l.source(), l.ability(), 3500);
      else if (l.origin() != null
          && l.resource().startsWith("necrolyte_pulse_")
          && rules.enabled("necrolyte_death_seeker")) c = seekerAt(p);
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
      this(m, p, j, k, cast, id, vis, HeroNecrolyteEvents.this.input.now);
    }

    Flight(Launch m, Point p, int j, int k, int cast, int id, int vis, int at) throws IOException {
      super(game.profile, "necrolyte", journal, m, p, j, k, cast, id, vis, at);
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
}
