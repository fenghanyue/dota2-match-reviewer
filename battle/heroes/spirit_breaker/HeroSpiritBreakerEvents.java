package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleLinkIndex.Connection;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;

/** Match-local evidence and event handlers for spirit_breaker. */
final class HeroSpiritBreakerEvents {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattlePositions actors;
  private final BattleCastIndex castIndex;
  private final BattleStatusInput tablesIn;
  private final BattleLaunchInput launchData;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleIntervals intervals;
  private final BattleMarkers markers;
  private final BattleLinkIndex beams;

  static void install(BattleRegistry registry) {
    new HeroSpiritBreakerEvents(registry);
  }

  private HeroSpiritBreakerEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    actors = registry.require(BattlePositions.class);
    castIndex = registry.require(BattleCastIndex.class);
    tablesIn = registry.require(BattleStatusInput.class);
    launchData = registry.require(BattleLaunchInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    intervals = registry.require(BattleIntervals.class);
    markers = registry.require(BattleMarkers.class);
    beams = registry.require(BattleLinkIndex.class);
    registry.require(BattleCycle.class).beforeLogs.on("spirit_breaker", 30, this::beforeLogs);
    registry.require(BattleCycle.class).afterLogs.on("spirit_breaker", 40, this::afterLogs);
    registry.require(BattleModifierEvents.class).consume.on("spirit_breaker", 80, this::consume);
    registry.require(BattleLinkEvents.class).observed.on("spirit_breaker", this::observed);
    registry.require(BattleTableEvents.class).endAt.on("spirit_breaker", this::endAt);
  }

  private static final String SB_CHARGE = "spirit_breaker_charge_of_darkness",
      SB_BASH = "spirit_breaker_greater_bash",
      SB_NET = "spirit_breaker_nether_strike",
      SB_POCKET = "spirit_breaker_planar_pocket";
  private int sbSlot = -1, sbWindup = -1, sbWindHandle;
  private Point sbPrevious;
  private int sbPreviousMask;

  private boolean breakerModifier(Modifier m, int tick) throws IOException {
    if (sbSlot < 0 || m.isAura() || m.caster() != handle(game.hero(sbSlot))) return false;
    String key =
        switch (m.name()) {
          case "modifier_spirit_breaker_charge_of_darkness" -> SB_CHARGE;
          case "modifier_spiritbreaker_greater_bash_knockback" -> SB_BASH;
          case "modifier_spirit_breaker_planar_pocket" -> SB_POCKET;
          default -> null;
        };
    int target = input.slot(m.parent());
    if (key == null
        || target < 0
        || !rules.enabled(key)
        || !key.equals(input.spell(input.entity(m.ability())))) return false;
    timedLink(m, target, sbSlot, key, tick);
    return true;
  }

  private void breakerPacket(int tick) throws IOException {
    Entity hero = game.hero(sbSlot), ability = input.findButton(hero, SB_NET);
    int h = handle(hero);
    if (!good(h) || !rules.enabled(SB_NET)) return;
    Point pt = position(hero);
    int vis = input.mask(hero);
    boolean preparing =
        Boolean.TRUE.equals(p(ability, "m_bInAbilityPhase"))
            && integer(n(hero, "m_iHealth"), 0) > 0;
    Cast cast = castIndex.byAbility.get(handle(ability));
    if (cast != null && cast.source() == h && SB_NET.equals(cast.key()) && cast.tick() == tick) {
      if (sbWindup >= 0 && sbWindHandle == h && cast.time() > sbWindup)
        phase(sbWindup, cast.time(), sbSlot, SB_NET, h, -1, null, null, 0, 1000, 0);
      if (input.slot(cast.target()) >= 0
          && sbPrevious != null
          && pt != null
          && sbPrevious.distance(pt) >= 22
          && (sbWindHandle == h || actors.previousHeroHandle[sbSlot] == h))
        phase(
            cast.time(),
            cast.time() + 1,
            sbSlot,
            SB_NET,
            h,
            input.slot(cast.target()),
            sbPrevious,
            pt,
            sbPreviousMask & vis,
            cast.id(),
            1);
      sbWindup = -1;
    } else if (preparing) {
      if (sbWindup < 0 || sbWindHandle != h) {
        sbWindup = input.now;
        sbWindHandle = h;
      }
    } else if (sbWindup >= 0) {
      if (sbWindHandle == h && input.now > sbWindup)
        phase(sbWindup, input.now, sbSlot, SB_NET, h, -1, null, null, vis, 1000, 0);
      sbWindup = -1;
    }
    sbPrevious = pt;
    sbPreviousMask = vis;
  }

  private void beforeLogs(int t) throws IOException {
    if (t == game.startTick()) sbSlot = input.slot("spirit_breaker");
  }

  private void afterLogs(int t, boolean synthetic) throws IOException {
    if (sbSlot >= 0 && !synthetic) breakerPacket(t);
  }

  private boolean consume(Modifier m, int tick, int j) throws IOException {
    return breakerModifier(m, tick);
  }

  private final class Charge extends Connection {
    Charge(Cast cast, int serial) {
      super(cast, serial);
    }

    public void truncate() throws IOException {
      close(input.now + 1, true);
    }

    @Override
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

    boolean matches(Launch l) {
      if (l.attack()
          || l.source() != 0
          || l.ability() != 0
          || !l.resource().isEmpty()
          || l.origin() == null
          || l.id() <= 0
          || l.target() == cast.source()
          || target != 0 && target != l.target()) return false;
      if (target == 0) return false;
      Point p = position(input.entity(cast.source()));
      return p != null && p.distance(l.origin()) <= 64;
    }

    boolean retire() throws IOException {
      if (tablesIn.endedMods.contains(serial) || tablesIn.deleted.contains(cast.source())) {
        close(input.now, false);
        return true;
      } else if (target != 0
          && (tablesIn.endedMods.contains(recipient) || tablesIn.deleted.contains(target))) {
        close(input.now, false);
      }

      return false;
    }

    void inspect(Modifier m, int tick) throws IOException {
      if (m.caster() != cast.source()
          || m.caster() == m.parent()
          || tablesIn.endedMods.contains(m.serial())
          || !BattleRules.connectionTarget(cast.key(), m.name())) return;
      attach(tick, m.parent(), m.serial());
    }

    void launches(int tick) throws IOException {
      if (this.tick != tick) return;
      Launch found = null;
      for (Launch l : launchData.launches)
        if (matches(l)) {
          if (found != null) {
            found = null;
            break;
          }
          found = l;
        }
      if (found == null) return;
      boolean shared = false;
      for (Connection other : beams.connecting.values())
        if (other != this
            && (other.cast.tick() == tick || other.tick == tick)
            && other.matches(found)) {
          shared = true;
          break;
        }
      if (shared) return;
      marker = found.id();
      beams.movementMarkers.add(found);
    }
  }

  private void observed(Modifier m, int tick, String key) throws IOException {
    if (m.caster() != m.parent() || tablesIn.endedMods.contains(m.serial())) return;
    if (key == null || !rules.enabled(key)) return;
    Cast c = castIndex.byAbility.get(m.ability());
    if (c == null
        || !c.key().equals(key)
        || c.slot() < 0
        || c.source() != m.caster()
        || c.tick() != tick) return;
    Connection old = beams.connecting.put(c.ability(), new Charge(c, m.serial()));
    if (old != null) old.close(input.now, false);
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
    intervals.register("spirit_breaker", m);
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

  private void phase(
      int from,
      int end,
      int actor,
      String skill,
      int handle,
      int target,
      Point origin,
      Point dest,
      int vis,
      int normal,
      int detail)
      throws IOException {
    if (actor < 0 || from < 0 || end <= from || !rules.enabled(skill)) return;
    journal.add(
        markers.phases,
        from,
        end,
        actor,
        journal.key(skill),
        handle,
        target,
        x(origin),
        y(origin),
        x(dest),
        y(dest),
        vis,
        normal,
        detail);
  }
}
