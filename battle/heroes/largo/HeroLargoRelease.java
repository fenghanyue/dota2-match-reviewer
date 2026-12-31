package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;

/** Order evidence, real source and release conditions for largo. */
final class HeroLargoRelease {
  // When a hero has to walk into range, the cast log can arrive more
  // than three seconds later. Retain one uninterrupted direct order.
  private static final int ORDER_TICKS = 90;

  static boolean pending(Order order, int count, boolean queued) {
    return count == 1 && !queued && (order.type() == 5 || order.type() == 6);
  }

  static boolean lateAim(int age, int type, boolean point, int target, int confirmed) {
    if (age <= ORDER_TICKS || age > 120) return false;
    return type == 5
        ? point && confirmed == 0
        : type == 6 && good(confirmed) && target == confirmed;
  }

  private final BattleInput input;
  private final BattleJournal journal;
  private final BattleCommands commands;
  private final BattleCastIndex castIndex;
  private final BattleStatusInput tablesIn;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleActors identity;
  private final BattleAttributes traits;
  private final BattleReleases releases;

  static void install(BattleRegistry registry) {
    new HeroLargoRelease(registry);
  }

  private HeroLargoRelease(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    commands = registry.require(BattleCommands.class);
    castIndex = registry.require(BattleCastIndex.class);
    tablesIn = registry.require(BattleStatusInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    identity = registry.require(BattleActors.class);
    traits = registry.require(BattleAttributes.class);
    releases = registry.require(BattleReleases.class);
    registry.require(BattleReleases.class).register("largo", this::cast, HeroLargoRelease::pending);
    registry.require(BattleAttributes.class).measure.on("largo", this::radius);
  }

  // A summon may cast automatically without an order. Require its
  // own newly applied modifier and resolved ability in this packet.
  // Simultaneous same-name units remain unassigned when ambiguous.
  private Modifier automatic(Log l) {
    Modifier result = null;
    for (Modifier m : tablesIn.pendingMods) {
      if (m.caster() != m.parent()
          || input.slot(m.caster()) >= 0
          || !BattleRules.sameCast(l.name(), m.name())
          || !l.name().equals(input.spell(input.entity(m.ability())))
          || !input.sameSource(l.actor(), input.entity(m.caster()))) continue;
      if (result != null && result.caster() != m.caster()) return null;
      result = m;
    }
    return result;
  }

  private void cast(Log l, int time) throws IOException {
    int actor = l.realActor() ? input.slot(l.actor()) : -1;
    Entity unit = actor < 0 ? null : game.hero(actor);
    int source = handle(unit);
    // A successful combat log is mandatory. An order can bind an entity,
    // but the last point in a queued order is never a confirmed destination.
    Order order = null;
    for (Iterator<Order> it = commands.orders.descendingIterator(); it.hasNext(); ) {
      Order o = it.next();
      if ((l.flags() & 256) != 0) break;
      if (o.type() == 30
          || !o.key().equals(l.name())
          || o.tick() > l.tick()
          || l.tick() - o.tick() > ORDER_TICKS
          || commands.consumedOrders.getOrDefault(o.source(), -1) == o.sequence()) continue;
      if (!l.realActor() && input.slot(o.source()) >= 0) continue;
      if (o.source() != source) {
        Entity other = input.entity(o.source());
        if (other == null || !input.sameSource(l.actor(), other)) continue;
        if (actor >= 0 && !identity.secondary(l.actor(), l, other, source, o)) continue;
      }
      order = o;
      break;
    }
    if (order != null && order.source() != source) {
      int original = source;
      source = order.source();
      unit = input.entity(source);
      actor = identity.actorSlot(l.actor(), original, source, input.slot(source));
    }
    int extraFlags = 0;
    if (order == null) {
      var resolved = identity.withoutOrder(l.actor(), l, source, unit);
      if (resolved != null) {
        source = resolved.source();
        unit = input.entity(source);
        extraFlags = resolved.flags();
      }
    }
    Modifier auto = source == 0 && !l.realActor() ? automatic(l) : null;
    if (auto != null) {
      source = auto.caster();
      unit = input.entity(source);
    }
    if (source == 0) {
      unit = identity.missing(l);
      source = handle(unit);
    }
    if (source == 0) {
      journal.unknown("unresolvedCaster", l.name(), l.actor());
      return;
    }
    int ability =
        order != null
            ? order.ability()
            : auto != null ? auto.ability() : handle(input.findButton(unit, l.name()));
    int target = l.realTarget() ? input.slot(l.target()) : -1;
    int targetHandle = target < 0 ? 0 : handle(game.hero(target));
    int proof = target < 0 ? 0 : BattleRules.LOG_TARGET;
    if (order != null) {
      commands.consumedOrders.put(source, order.sequence());
      Entity candidate = input.entity(order.target());
      // CAST_RUNE logs dota_unknown. Restrict the order to a live
      // rune handle. The tongue still requires the actual particle.
      if (candidate != null
          && order.type() == 26
          && "largo_catchy_lick".equals(l.name())
          && target < 0
          && "CDOTA_Item_Rune".equals(name(candidate))) {
        targetHandle = order.target();
        proof = BattleRules.UNIT_ORDER;
      }
      if (candidate != null
          && order.type() == 6
          && (BattleRules.sameUnit(l.target(), input.definition(candidate))
              || BattleRules.targetMatches(
                  l.target(), game.unitName(candidate), integer(n(candidate, "m_iTeamNum"), 0)))) {
        targetHandle = order.target();
        target = input.slot(targetHandle);
        proof = BattleRules.LOG_TARGET | BattleRules.UNIT_ORDER;
      }
    }
    // Never turn an ambiguous same-name unit into the primary hero.
    if ((l.flags() & 128) != 0) {
      target = -1;
      if (input.slot(targetHandle) >= 0) {
        targetHandle = 0;
        proof = 0;
      }
    }
    int flags = l.flags() | extraFlags;
    Entity button = input.entity(ability);
    if (Boolean.TRUE.equals(p(button, "m_bStolen"))) flags |= 1;
    if (game.hasUpgrade(source, true)) flags |= 2;
    if (game.hasUpgrade(source, false)) flags |= 4;
    int normal = BattleCatalog.radius(l.name(), l.level());
    if (normal > 0 && rules.enabled(l.name()))
      normal += BattleCatalog.radiusBonus(l.name(), castIndex.talents.get(source));
    Point start = position(unit);
    Cast c =
        new Cast(
            journal.casts.size(),
            time,
            l.tick(),
            l.name(),
            actor,
            source,
            ability,
            targetHandle,
            l.level(),
            l.mask(),
            flags,
            start,
            normal,
            order != null && order.type() == 5 ? order.point() : null,
            l.target());
    castIndex.recent.addLast(c);
    if (good(ability)) castIndex.byAbility.put(ability, c);
    int controller = integer(n(unit, "m_iPlayerID"), -1);
    Point at = position(input.entity(targetHandle));
    // A delayed order can corroborate a known target or identify a
    // ground command. Never use it to select a caster, target or path.
    if (actor >= 0 && (l.flags() & 256) == 0) {
      Order last = commands.pendingAim[actor];
      commands.pendingAim[actor] = null;
      if (order == null
          && last != null
          && (l.flags() & (32 | 128)) == 0
          && last.source() == source
          && good(ability)
          && last.ability() == ability
          && last.key().equals(l.name())
          && last.sequence() != commands.consumedOrders.getOrDefault(source, -1)
          && lateAim(
              l.tick() - last.tick(),
              last.type(),
              last.point() != null,
              last.target(),
              targetHandle)) {
        order = last;
        if (order.type() == 6) proof |= BattleRules.UNIT_ORDER;
      }
    }
    journal.add(
        journal.casts,
        time,
        journal.key(l.name()),
        actor,
        target,
        l.mask(),
        source,
        ability,
        targetHandle,
        l.tick(),
        l.level(),
        flags,
        order == null ? 0 : order.type(),
        controller,
        x(start),
        y(start),
        order == null ? -1 : order.tick(),
        proof,
        x(at),
        y(at),
        time);
    if (actor < 0) {
      Object[] row = Arrays.copyOf(journal.casts.get(c.id()), 25);
      row[20] = -1;
      row[21] = -1;
      row[22] = l.realActor() ? input.slot(l.actor()) : -1;
      row[23] = journal.key(l.actor());
      row[24] = input.ownerSlot(unit);
      journal.casts.set(c.id(), row);
    }
    releases.accepted(c.key(), c, l, unit, target, at);
  }

  private int radius(Cast c) {
    if (c.radius() == 0 || !rules.enabled(c.key())) return c.radius();
    int bonus = traits.areaBonus(c);
    return c.radius() + bonus;
  }
}
