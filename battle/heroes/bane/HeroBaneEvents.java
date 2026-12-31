package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.processor.runner.Context;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;

/** Match-local evidence and event handlers for bane. */
final class HeroBaneEvents {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattleCommands commands;
  private final BattleCastIndex castIndex;
  private final BattleStatusInput tablesIn;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleChannelIndex channelRows;
  private final BattleChannelEvents channelsIn;

  static void install(BattleRegistry registry) {
    new HeroBaneEvents(registry);
  }

  private HeroBaneEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    commands = registry.require(BattleCommands.class);
    castIndex = registry.require(BattleCastIndex.class);
    tablesIn = registry.require(BattleStatusInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    channelRows = registry.require(BattleChannelIndex.class);
    channelsIn = registry.require(BattleChannelEvents.class);
    registry.require(BattleCycle.class).reset.on("bane", 0, this::reset);
    registry.require(BattleObjectEvents.class).beforeLinks.on("bane", 10, this::beforeLinks);
    registry.require(BattleCompletion.class).earlyStatuses.on("bane", 10, this::earlyStatuses);
    registry
        .require(BattleLogEvents.class)
        .combat
        .on("bane", 0, this::combat, "modifier_add", "modifier_remove");
    registry.require(BattleButtonEvents.class).order.on("bane", 10, this::order);
    registry.require(BattleButtonEvents.class).orderType.on("bane", this::orderType);
    registry.require(BattleButtonEvents.class).alt.on("bane", this::alt);
    registry.require(BattleChannelEvents.class).channelStart.on("bane", this::channelStart);
    registry.require(BattleChannelEvents.class).close.on("bane", this::close);
    registry.require(BattleChannelEvents.class).mode.on("bane", this::mode);
  }

  // The log dates the effect; the modifier table identifies the affected unit,
  // the casting entity and its own spell. Two Grip illusions share a log name.
  private static final String NIGHTMARE = "bane_nightmare", GRIP = "bane_fiends_grip";

  private static int baneKind(String name) {
    if (name == null) return -1;
    return switch (name) {
      case "modifier_" + NIGHTMARE -> 0;
      case "modifier_" + NIGHTMARE + "_invulnerable" -> 1;
      case "modifier_" + GRIP -> 2;
      case "modifier_" + GRIP + "_cast_illusion" -> 3;
      default -> -1;
    };
  }

  private record BaneStamp(int kind, String actor, String target, boolean add) {}

  private final Map<BaneStamp, Integer> baneTimes = new HashMap<>();
  private final Map<Integer, BaneState> baneLive = new LinkedHashMap<>();
  private final List<Object[]> baneStates = new ArrayList<>();
  private final Map<Integer, Order> nightmareAttacks = new HashMap<>();

  private final class BaneState {
    final Modifier m;
    final Cast cast;
    final int kind, from, target, previous;
    final String victim;
    final Point direction;
    final List<Integer> track = new ArrayList<>();

    BaneState(Modifier m, Cast c, int kind, BaneState prior) {
      this.m = m;
      cast = c;
      this.kind = kind;
      target = input.slot(m.parent());
      victim = game.unitName(input.entity(m.parent()));
      from = Math.max(c.time(), stamp(true));
      previous = prior == null ? 0 : prior.m.parent();
      direction = kind != 0 ? null : prior != null ? prior.direction : nightmareVector(c, m);
    }

    int stamp(boolean add) {
      Integer time = baneTimes.get(new BaneStamp(kind, game.heroName(cast.slot()), victim, add));
      return time != null && Math.abs(time - input.now) <= 100 ? time : input.now;
    }

    void sample() throws IOException {
      Entity a = input.entity(m.parent()), b = input.entity(m.caster());
      Point p = position(a), q = position(b);
      int n = track.size(), tm = input.mask(a), sm = input.mask(b);
      if (p == null || q == null || n > 0 && track.get(n - 7) >= input.now) return;
      if (n > 0
          && track.get(n - 6) == x(p)
          && track.get(n - 5) == y(p)
          && track.get(n - 4) == tm
          && track.get(n - 3) == x(q)
          && track.get(n - 2) == y(q)
          && track.get(n - 1) == sm) return;
      journal.point();
      track.add(n == 0 ? from : input.now);
      track.add(x(p));
      track.add(y(p));
      track.add(tm);
      track.add(x(q));
      track.add(y(q));
      track.add(sm);
    }

    void close(int end) throws IOException {
      trimAfter(track, 7, end - 1);
      if (end <= from || track.isEmpty()) return;
      journal.add(
          baneStates,
          from,
          end,
          cast.id(),
          kind,
          target,
          m.parent(),
          m.caster(),
          m.ability(),
          m.serial(),
          m.duration(),
          x(direction),
          y(direction),
          previous,
          track);
    }
  }

  private Point nightmareVector(Cast c, Modifier m) {
    if (c.target() != m.parent()
        || !Boolean.FALSE.equals(p(input.entity(c.ability()), "m_bAltCastState"))) return null;
    Object[] row = journal.casts.get(c.id());
    if ((int) row[11] != 6) return null;
    // The consecutive vector and unit orders can span packets. Preserve
    // the actual click, even when the target reached it during cast time.
    int orderTick = (int) row[15], sequence = commands.consumedOrders.getOrDefault(c.source(), -1);
    for (Iterator<Order> it = commands.orders.descendingIterator(); it.hasNext(); ) {
      Order o = it.next();
      if (o.tick() < orderTick - 2) break;
      if (o.type() == 30
          && o.tick() <= orderTick
          && o.sequence() + 1 == sequence
          && o.ability() == c.ability()
          && o.source() == c.source()
          && o.target() == c.target()
          && o.point() != null) return o.point();
    }
    return null;
  }

  private BaneState nightmareHandoff(Cast c, Modifier m, int tick) {
    // An attack on a sleeper is intercepted before it launches or deals
    // damage. Require the attack order AND a same-clock state handoff.
    Order attack = nightmareAttacks.get(m.parent());
    if (attack == null || tick - attack.tick() > 30 || m.parent() == c.source()) return null;
    for (BaneState s : baneLive.values()) {
      if (s.cast != c || s.kind != 0 || attack.target() != s.m.parent() || attack.tick() < c.tick())
        continue;
      Integer removed = baneTimes.get(new BaneStamp(0, game.heroName(c.slot()), s.victim, false));
      Integer added =
          baneTimes.get(
              new BaneStamp(
                  0, game.heroName(c.slot()), game.unitName(input.entity(m.parent())), true));
      if (removed != null && removed.equals(added) && Math.abs(removed - input.now) <= 100)
        return s;
    }
    return null;
  }

  private Cast gripOwner(Modifier m) {
    // The summon modifier binds the illusion handle to its real creator.
    // The illusion's own channel then acts through a different button.
    for (Modifier summon : tablesIn.modifiers.values())
      if (summon.parent() == m.caster()
          && summon.name().equals("modifier_" + GRIP + "_illusion")
          && summon.ability() != m.ability()) {
        Cast c = castIndex.byAbility.get(summon.ability());
        if (c != null
            && GRIP.equals(c.key())
            && c.source() == summon.caster()
            && c.target() == m.parent()
            && input.now - c.time() <= 300
            && c.slot() >= 0
            && (c.flags() & 2) != 0) return c;
      }
    return null;
  }

  private void updateBane(int tick) throws IOException {
    for (Modifier m : tablesIn.pendingMods) {
      int kind = baneKind(m.name());
      if (kind < 0
          || tablesIn.endedMods.contains(m.serial())
          || !good(m.caster())
          || !good(m.ability())
          || m.duration() <= 0
          || endedUnit(m.parent())) continue;
      String k = kind < 2 ? NIGHTMARE : GRIP;
      if (!rules.enabled(k) || !k.equals(input.spell(input.entity(m.ability())))) continue;
      Cast c = kind == 3 ? gripOwner(m) : castIndex.byAbility.get(m.ability());
      if (c == null
          || c.slot() < 0
          || !k.equals(c.key())
          || kind != 3 && c.source() != m.caster()
          || kind == 2 && m.parent() != c.target()) continue;
      BaneState prior = kind == 0 ? nightmareHandoff(c, m, tick) : null;
      BaneState state = new BaneState(m, c, kind, prior);
      baneLive.put(m.serial(), state);
    }
    if (baneLive.isEmpty()) return;
    for (Iterator<BaneState> it = baneLive.values().iterator(); it.hasNext(); ) {
      BaneState s = it.next();
      Modifier m = s.m;
      if (tablesIn.endedMods.contains(m.serial())
          || endedUnit(m.parent())
          || s.kind >= 2 && endedUnit(m.caster())
          || s.kind == 3 && real(n(input.entity(m.ability()), "m_flChannelStartTime"), 0) <= 0) {
        s.close(s.stamp(false));
        it.remove();
      } else s.sample();
    }
    if (baneLive.isEmpty()) nightmareAttacks.clear();
  }

  private void reset() {
    baneTimes.clear();
    baneLive.clear();
    nightmareAttacks.clear();
  }

  private void beforeLinks(int tick) throws IOException {
    updateBane(tick);
  }

  private void earlyStatuses(Map<String, Object> out) throws IOException {
    for (BaneState s : baneLive.values()) s.close(input.now + 1);
    if (!baneStates.isEmpty()) out.put("baneStates", baneStates);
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
    if (game.active()
        && (type.equals("modifier_add") || type.equals("modifier_remove"))
        && baneKind(k) >= 0
        && baneTimes.size() < 4096)
      baneTimes.put(
          new BaneStamp(baneKind(k), actor, target, type.equals("modifier_add")), input.logTime(e));
  }

  private void order(Context ctx, CDOTAUserMsg_SpectatorPlayerUnitOrders o) {
    if (!baneLive.isEmpty() && o.getOrderType() == 4 && !o.getQueue() && o.getUnitsCount() <= 64) {
      int target = handle(input.index(o.getTargetIndex()));
      for (int i = 0; i < o.getUnitsCount(); i++) {
        int source = handle(input.index(o.getUnits(i)));
        if (good(source) && good(target) && nightmareAttacks.size() < 1024)
          nightmareAttacks.put(
              source,
              new Order(ctx.getTick(), source, 0, null, 4, target, null, o.getSequenceNumber()));
      }
    }
  }

  private boolean orderType(String k, int type) {
    return type == 40 && NIGHTMARE.equals(k) && rules.enabled(k);
  }

  private boolean alt(String k) {
    return NIGHTMARE.equals(k);
  }

  private void channelStart(Entity button, int id, int tick, String k) throws IOException {
    Cast c = castIndex.byAbility.get(id);
    if (c == null || !c.key().equals(k) || input.now - c.time() > 200)
      c = castIndex.closest(k, handle(game.reference(button, "m_hCaster")), id, 200);
    if (c == null) {
      journal.note("unmatchedChannel");
      return;
    }
    Channel old = channelRows.openChannels.get(id);
    if (old != null && old.cast() == c) return;
    channelsIn.channelEnd(id);
    int normal = BattleCatalog.channel(k, c.level());
    if (GRIP.equals(k) && rules.enabled(k)) {
      // The advertised grip includes spell duration amplification.
      for (Modifier m : tablesIn.pendingMods)
        if (baneKind(m.name()) == 2
            && m.caster() == c.source()
            && m.ability() == id
            && m.parent() == c.target()
            && m.duration() > 0) normal = m.duration();
    }
    channelRows.openChannels.put(id, new Channel(c.time(), c, normal, null, input.packet()));
  }

  private void close(int handle, Channel ch) throws IOException {
    int end = input.now;
    if (end <= ch.start()) return;
    Point dest = null;
    journal.add(
        journal.channels, ch.start(), end, ch.cast().id(), ch.normal(), handle, x(dest), y(dest));
  }

  private void mode(int handle, int source, int j, int tick, String k, Entity button)
      throws IOException {
    if (k == null || handle(input.findButton(game.hero(j), k)) != handle) return;
    if (p(button, NIGHTMARE.equals(k) ? "m_bAltCastState" : "m_bAutoCastState")
        instanceof Boolean on)
      journal.add(
          journal.actions, input.now, journal.key(k), j, source, handle, on ? 1 : 0, -1, tick, 0);
  }

  private boolean endedUnit(int h) {
    return tablesIn.deleted.contains(h) || integer(n(input.entity(h), "m_iHealth"), 0) <= 0;
  }
}
