package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleFlightIndex.Tracking;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.wire.dota.common.proto.DOTAModifiers.CDOTAModifierBuffTableEntry;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;

/** Match-local evidence and event handlers for winter_wyvern. */
final class HeroWinterWyvernEvents {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattleCastIndex castIndex;
  private final BattleStatusInput tablesIn;
  private final BattleLaunchInput launchData;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleIntervals intervals;
  private final BattleFlightIndex travel;
  private final BattleAttributes traits;
  private final BattleLaunchEvents flying;

  static void install(BattleRegistry registry) {
    new HeroWinterWyvernEvents(registry);
  }

  private HeroWinterWyvernEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    castIndex = registry.require(BattleCastIndex.class);
    tablesIn = registry.require(BattleStatusInput.class);
    launchData = registry.require(BattleLaunchInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    intervals = registry.require(BattleIntervals.class);
    travel = registry.require(BattleFlightIndex.class);
    traits = registry.require(BattleAttributes.class);
    flying = registry.require(BattleLaunchEvents.class);
    registry.require(BattleTableEvents.class).refresh.on("winter_wyvern", this::refresh);
    registry.require(BattleModifierEvents.class).consume.on("winter_wyvern", 240, this::consume);
    registry.require(BattleLaunchEvents.class).launch.on("winter_wyvern", this::launch);
  }

  private static final String SPLINTER = "winter_wyvern_splinter_blast",
      CURSE = "winter_wyvern_winters_curse",
      CONTROLLED = "modifier_" + CURSE,
      FROZEN = CONTROLLED + "_aura";

  private boolean refresh(int id, String k, CDOTAModifierBuffTableEntry entry, Modifier old) {
    // A new victim extends the existing aura in place. Preserve the
    // packet that advertised the new total, including non-hero joins.
    if (entry != null
        && FROZEN.equals(k)
        && old != null
        && old.serial() == entry.getSerialNum()
        && old.parent() == entry.getParent()
        && entry.hasDuration()
        && old.duration() != millis(entry.getDuration())) {
      Modifier next =
          new Modifier(
              old.serial(),
              old.parent(),
              old.caster(),
              old.ability(),
              old.aura(),
              old.name(),
              entry.getAbilityLevel(),
              millis(entry.getDuration()),
              old.isAura());
      tablesIn.modifiers.put(id, next);
      tablesIn.pendingMods.add(next);
      return true;
    }
    return false;
  }

  private boolean consume(Modifier m, int tick, int j) throws IOException {
    if ((FROZEN.equals(m.name()) || CONTROLLED.equals(m.name()))
        && input.slot(m.parent()) >= 0
        && input.slot(m.caster()) >= 0
        && rules.enabled(CURSE)
        && CURSE.equals(input.spell(input.entity(m.ability())))) {
      if (FROZEN.equals(m.name())) {
        Cast cast = castIndex.byAbility.get(m.ability());
        if (cast == null
            || !CURSE.equals(cast.key())
            || cast.source() != m.caster()
            || cast.target() != m.parent()
            || Math.abs(cast.time() - input.now) > 6500) return true;
      } else if (!m.isAura() || !good(m.aura()) || m.aura() == m.parent()) return true;
      Object[] prior = intervals.heroEffects.get(m.serial());
      if (prior != null) prior[9] = input.now;
      heroLink(m, input.slot(m.parent()), CURSE);
      return true;
    }
    return false;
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
    // Secondary shards have a native launch location but no source
    // entity. Check vision at both the actual pivot and destination.
    boolean split = c != null && SPLINTER.equals(k) && !l.attack() && c.slot() == actor;
    if (split && l.source() == 0 && l.origin() != null && good(c.target()))
      vis = input.mask(input.entity(c.target())) & input.mask(dest);
    Flight track = new Flight(l, p, actor, target, c == null ? -1 : c.id(), journal.key(k), vis);
    if (split)
      track.splitRadius =
          500
              + traits.areaBonus(c)
              + (castIndex
                      .talents
                      .getOrDefault(c.source(), Set.of())
                      .contains("special_bonus_unique_winter_wyvern_2")
                  ? 175
                  : 0);
    travel.tracking.put(l.id(), track);
  }

  private final class Flight extends Tracking {
    int splitRadius;

    Flight(Launch m, Point p, int j, int k, int cast, int id, int vis) throws IOException {
      this(m, p, j, k, cast, id, vis, HeroWinterWyvernEvents.this.input.now);
    }

    Flight(Launch m, Point p, int j, int k, int cast, int id, int vis, int at) throws IOException {
      super(game.profile, "winter_wyvern", journal, m, p, j, k, cast, id, vis, at);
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
      if (splitRadius > 0)
        emitted =
            a(
                from,
                end,
                name,
                actor,
                target,
                1,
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
                launch.ability(),
                splitRadius);
      else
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

  private void heroLink(Modifier m, int target, String ability) throws IOException {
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
            input.mask(input.entity(m.parent())));
    if (FROZEN.equals(m.name())) {
      row = java.util.Arrays.copyOf(row, 14);
      row[13] = 525 + HeroWinterWyvernDefinition.INSTANCE.areaBonus(traits, m.caster());
    }
    journal.add(journal.links, row);
    intervals.heroEffects.put(m.serial(), row);
  }
}
