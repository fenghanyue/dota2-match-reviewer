package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;

/** Match-local evidence and event handlers for dazzle. */
final class HeroDazzleEvents {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattleStatusInput tablesIn;
  private final BattleLaunchInput launchData;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleIntervals intervals;
  private final BattleHitEvents damageIn;

  static void install(BattleRegistry registry) {
    new HeroDazzleEvents(registry);
  }

  private HeroDazzleEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    tablesIn = registry.require(BattleStatusInput.class);
    launchData = registry.require(BattleLaunchInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    intervals = registry.require(BattleIntervals.class);
    damageIn = registry.require(BattleHitEvents.class);
    registry.require(BattleActors.class).secondary.on("dazzle", this::secondary);
    registry.require(BattleActors.class).actorSlot.on("dazzle", this::actorSlot);
    registry.require(BattleActors.class).withoutOrder.on("dazzle", this::withoutOrder);
    registry.require(BattleCycle.class).reset.on("dazzle", 0, this::reset);
    registry.require(BattleCycle.class).beforeLogs.on("dazzle", 10, this::beforeLogs);
    registry.require(BattleCompletion.class).lateStatuses.on("dazzle", 30, this::lateStatuses);
    registry.require(BattleLogEvents.class).healing.on("dazzle", this::healing);
    registry.require(BattleModifierEvents.class).consume.on("dazzle", 330, this::consume);
    registry.require(BattleHitEvents.class).observed.on("dazzle", this::observed);
    registry.require(BattleLaunchEvents.class).actor.on("dazzle", 0, this::actor);
  }

  private static final String DZ_POISON = "dazzle_poison_touch",
      DZ_GRAVE = "dazzle_shallow_grave",
      DZ_WAVE = "dazzle_shadow_wave",
      DZ_PROJECTION = "dazzle_nothl_projection",
      DZ_END = DZ_PROJECTION + "_end",
      DZ_REALM = "dazzle_through_the_realm",
      DZ_SOUL = "modifier_" + DZ_PROJECTION + "_soul_debuff",
      DZ_BODY = "modifier_" + DZ_PROJECTION + "_physical_body_debuff",
      DZ_RETURN = "modifier_" + DZ_PROJECTION + "_projectile_return",
      DZ_SHIFT = "modifier_" + DZ_REALM,
      DZ_HIT_MOD = "modifier_" + DZ_POISON;
  private static final int DZ_UNBOUND = 1 << 19, DZ_HEAL = 1 << 20, DZ_TOUCH = 1 << 21;
  private final Map<Integer, DazzleProjection> dazzleLive = new LinkedHashMap<>();
  private final List<Object[]> dazzleProjection = new ArrayList<>();
  private final Map<Long, Integer> dazzleTouch = new HashMap<>();
  private boolean dazzleRoster;

  private final class DazzleProjection {
    final int actor, body, soul, bodySerial, soulSerial, ability, normal;
    final List<Integer> track = new ArrayList<>();
    final Map<Integer, Float> cooldowns = new HashMap<>();
    final Set<Integer> spent = new HashSet<>();
    int start, phase, phaseSerial, last, returnSpeed;

    void updateButtons() {
      spent.clear();
      for (int h : new int[] {body, soul})
        for (String list : new String[] {"m_hItems.", "m_vecAbilities."}) {
          Entity unit = input.entity(h);
          if (unit == null) continue;
          for (int i = 0; i < (list.equals("m_hItems.") ? 18 : 32); i++) {
            Entity button = game.reference(unit, list + SHORT[i]);
            if (button == null) continue;
            float cd = real(n(button, "m_fCooldown"), -1);
            Float old = cooldowns.put(button.getHandle(), cd);
            if (old != null && old >= 0 && cd > old + .05f) spent.add(button.getHandle());
          }
        }
    }

    Point returnPoint;

    DazzleProjection(int actor, Modifier body, Modifier soul) {
      this.actor = actor;
      this.body = body.parent();
      this.soul = soul.parent();
      bodySerial = body.serial();
      soulSerial = soul.serial();
      ability = body.ability();
      normal = soul.duration();
      start = input.now;
    }

    void sample() throws IOException {
      Entity host = input.entity(body), spirit = input.entity(soul);
      Point a = position(host), b = position(spirit);
      if (phase == 1 && a != null && returnPoint != null) {
        // Native homing return has its own projectile, while the
        // hidden clone's position can stay at the takeoff point.
        double step = Math.max(0, input.now - last) * returnSpeed / 1000d,
            dist = returnPoint.distance(a);
        double f = Math.min(1, step / Math.max(.01, dist));
        b =
            returnPoint =
                new Point(
                    (float) (returnPoint.x() + (a.x() - returnPoint.x()) * f),
                    (float) (returnPoint.y() + (a.y() - returnPoint.y()) * f));
        last = input.now;
      }
      if (a == null || b == null || x(a) <= 0 || y(a) <= 0 || x(b) <= 0 || y(b) <= 0) return;
      trimAfter(track, 7, input.now - 1);
      int len = track.size(), sm = phase == 1 ? 0 : input.mask(spirit), bm = input.mask(host);
      if (len >= 7
          && track.get(len - 6) == x(a)
          && track.get(len - 5) == y(a)
          && track.get(len - 4) == bm
          && track.get(len - 3) == x(b)
          && track.get(len - 2) == y(b)
          && track.get(len - 1) == sm) return;
      journal.point();
      Collections.addAll(track, input.now, x(a), y(a), bm, x(b), y(b), sm);
    }

    void finish(int end) throws IOException {
      trimAfter(track, 7, end - 1);
      if (end > start && !track.isEmpty())
        journal.add(
            dazzleProjection,
            track.get(0),
            end,
            actor,
            body,
            soul,
            phase,
            normal,
            new ArrayList<>(track));
      track.clear();
    }
  }

  private DazzleProjection dazzleSpirit(int h) {
    for (DazzleProjection z : dazzleLive.values()) if (z.soul == h) return z;
    return null;
  }

  private static long dazzlePair(int a, int b) {
    return ((long) a << 24) | b;
  }

  private void updateDazzle(int tick) throws IOException {
    for (var it = dazzleLive.values().iterator(); it.hasNext(); ) {
      DazzleProjection z = it.next();
      if (endedUnit(z.body)
          || tablesIn.endedMods.contains(z.bodySerial)
          || z.phase != 0 && tablesIn.endedMods.contains(z.phaseSerial)) {
        z.finish(input.now);
        it.remove();
        continue;
      }
      Modifier shift = null, returning = null;
      Launch launch = null;
      if (z.phase == 0) {
        for (Modifier m : tablesIn.pendingMods) {
          if (DZ_SHIFT.equals(m.name())
              && m.parent() == z.body
              && m.caster() == z.soul
              && DZ_REALM.equals(input.spell(input.entity(m.ability())))) shift = m;
          if (DZ_RETURN.equals(m.name())
              && m.parent() == z.soul
              && m.caster() == z.body
              && m.ability() == z.ability) returning = m;
        }
        for (Launch l : launchData.launches)
          if (l.source() == z.soul
              && l.target() == z.body
              && l.ability() == z.ability
              && l.speed() > 0
              && "dazzle_nothl_voyage_soul_ride".equals(l.resource())) {
            launch = l;
            break;
          }
        if (shift != null || returning != null && launch != null) {
          z.finish(input.now);
          z.phase = shift != null ? 2 : 1;
          z.phaseSerial = (shift != null ? shift : returning).serial();
          z.start = input.now;
          if (z.phase == 1) {
            z.returnSpeed = launch.speed();
            z.last = input.now;
            z.returnPoint =
                launch.origin() != null ? launch.origin() : position(input.entity(z.soul));
          }
        } else if (tablesIn.endedMods.contains(z.soulSerial) || endedUnit(z.soul)) {
          z.finish(input.now);
          it.remove();
          continue;
        }
      }
      z.sample();
      if (z.phase == 0) z.updateButtons();
    }
    for (Modifier soul : tablesIn.pendingMods)
      if (DZ_SOUL.equals(soul.name())
          && !tablesIn.endedMods.contains(soul.serial())
          && rules.enabled(DZ_PROJECTION)
          && soul.parent() != soul.caster()
          && soul.duration() > 0
          && DZ_PROJECTION.equals(input.spell(input.entity(soul.ability())))) {
        int actor = input.slot(soul.caster());
        Entity spirit = input.entity(soul.parent());
        if (actor < 0
            || !"dazzle".equals(game.heroName(actor))
            || input.slot(soul.parent()) >= 0
            || !"CDOTA_Unit_Hero_Dazzle".equals(name(spirit))
            || input.ownerSlot(spirit) != actor
            || endedUnit(soul.caster())
            || endedUnit(soul.parent())
            || dazzleLive.containsKey(soul.caster())) continue;
        for (Modifier body : tablesIn.pendingMods)
          if (DZ_BODY.equals(body.name())
              && body.parent() == soul.caster()
              && body.caster() == body.parent()
              && body.ability() == soul.ability()
              && !tablesIn.endedMods.contains(body.serial())) {
            DazzleProjection z = new DazzleProjection(actor, body, soul);
            dazzleLive.put(z.body, z);
            z.sample();
            z.updateButtons();
            break;
          }
      }
    dazzleTouch.values().removeIf(at -> input.now - at > 3000);
    for (Launch l : launchData.launches)
      if (good(l.source())
          && good(l.target())
          && DZ_POISON.equals(input.spell(input.entity(l.ability()))))
        dazzleTouch.put(dazzlePair(l.source(), l.target()), input.now);
    for (Modifier m : tablesIn.pendingMods)
      if (DZ_HIT_MOD.equals(m.name())
          && input.slot(m.parent()) >= 0
          && rules.enabled(DZ_POISON)
          && DZ_POISON.equals(input.spell(input.entity(m.ability())))
          && dazzleTouch.remove(dazzlePair(m.caster(), m.parent())) != null) {
        DazzleProjection z = dazzleSpirit(m.caster());
        int actor = z == null ? input.slot(m.caster()) : z.actor, target = input.slot(m.parent());
        Point at = position(input.entity(m.parent()));
        if (actor >= 0
            && "dazzle".equals(game.heroName(actor))
            && at != null
            && !Objects.equals(game.team(actor), game.team(target)))
          journal.add(
              journal.hits,
              input.now,
              journal.key(DZ_POISON),
              actor,
              target,
              input.mask(input.entity(m.parent())),
              x(at),
              y(at),
              tick,
              m.parent(),
              0,
              -1,
              -1,
              DZ_TOUCH,
              -1);
      }
  }

  private boolean secondary(Log l, Entity other, int source, Order o) {
    DazzleProjection dz = dazzleLive.get(source);
    return dz != null
        && dz.soul == o.source()
        && dz.phase == 0
        && handle(input.findButton(other, l.name())) == o.ability();
  }

  private int actorSlot(int original, int source, int normal) {
    DazzleProjection dz = dazzleLive.get(original);
    return dz != null && source == dz.soul ? dz.actor : normal;
  }

  private BattleActors.Origin withoutOrder(Log l, int source, Entity unit) {
    DazzleProjection dz = dazzleLive.get(source);
    boolean dazzleUnbound = false;
    if (dz != null && !DZ_PROJECTION.equals(l.name())) {
      boolean confirmed = DZ_END.equals(l.name()) && dz.phase == 1;
      Entity spirit = input.entity(dz.soul);
      int button = handle(input.findButton(spirit, l.name()));
      if (dz.phase == 0 && good(button)) {
        for (Launch launch : launchData.launches)
          if (launch.source() == dz.soul && launch.ability() == button) confirmed = true;
        for (Modifier m : tablesIn.pendingMods)
          if (m.caster() == dz.soul
              && m.ability() == button
              && (input.slot(l.target()) >= 0
                      && m.parent() == handle(game.hero(input.slot(l.target())))
                  || input.sameSource(l.target(), input.entity(m.parent())))) confirmed = true;
        // A successful combat log is still required. Of the two
        // native buttons, only the one used this packet can serve
        // as a fallback when the replay did not record the order.
        Entity press = input.entity(button), bodyButton = input.findButton(unit, l.name());
        if (dz.spent.contains(handle(press)) && !dz.spent.contains(handle(bodyButton)))
          confirmed = true;
      }
      if (confirmed && good(button)) {
        unit = spirit;
        source = dz.soul;
      } else if (dz.phase == 0) dazzleUnbound = true;
    }
    return new BattleActors.Origin(source, dazzleUnbound ? DZ_UNBOUND : 0);
  }

  private void reset() {
    dazzleLive.clear();
    dazzleTouch.clear();
    dazzleRoster = false;
  }

  private void beforeLogs(int t) throws IOException {
    if (t == game.startTick() || !dazzleRoster) dazzleRoster = game.heroNames().contains("dazzle");
    if (dazzleRoster) updateDazzle(t);
  }

  private void lateStatuses(Map<String, Object> out) throws IOException {
    for (DazzleProjection z : dazzleLive.values()) z.finish(input.now + 1);
    if (!dazzleProjection.isEmpty()) out.put("dazzleProjection", dazzleProjection);
  }

  private boolean healing(String k, boolean realTarget) {
    return (DZ_GRAVE.equals(k) || DZ_WAVE.equals(k)) && realTarget;
  }

  private boolean consume(Modifier m, int tick, int j) throws IOException {
    if (j >= 0
        && !m.isAura()
        && (m.name().equals("modifier_" + DZ_GRAVE) || m.name().equals("modifier_hexxed"))) {
      String k = m.name().equals("modifier_hexxed") ? DZ_POISON : DZ_GRAVE;
      DazzleProjection projection = dazzleSpirit(m.caster());
      int actor = projection == null ? input.slot(m.caster()) : projection.actor;
      if (actor >= 0
          && "dazzle".equals(game.heroName(actor))
          && k.equals(input.spell(input.entity(m.ability())))
          && rules.enabled(k)
          && m.duration() > 0
          && (k.equals(DZ_GRAVE) || projection != null)) {
        Object[] row =
            a(
                input.now,
                j,
                journal.key(m.name()),
                actor,
                m.aura(),
                m.serial(),
                m.parent(),
                m.caster(),
                journal.key(k),
                -1,
                m.duration(),
                m.ability(),
                input.mask(input.entity(m.parent())));
        journal.add(journal.links, row);
        intervals.heroEffects.put(m.serial(), row);
        return true;
      }
    }
    return false;
  }

  private void observed(Log l) throws IOException {
    int target = l.realTarget() ? input.slot(l.target()) : -1;
    int actor = l.realActor() ? input.slot(l.actor()) : -1;
    if (actor < 0 && target < 0) return;
    // Never attach a damage tick to the most recent cast by
    // proximity alone. Keep the hit at the observed target.
    int victim = target >= 0 ? handle(game.hero(target)) : damageIn.additionalTarget(l, actor);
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
          l.flags()
              | (l.type().equals("heal") && (DZ_GRAVE.equals(l.name()) || DZ_WAVE.equals(l.name()))
                  ? DZ_HEAL
                  : 0),
          -1);
    }
  }

  private int actor(Launch l, int actor) {
    DazzleProjection projection = dazzleSpirit(l.source());
    if (projection != null) {
      if ("dazzle_nothl_voyage_soul_ride".equals(l.resource()))
        return -2; // rendered as the matched return phase
      if (projection.phase == 0) actor = projection.actor;
    }
    return actor;
  }

  private boolean endedUnit(int h) {
    return tablesIn.deleted.contains(h) || integer(n(input.entity(h), "m_iHealth"), 0) <= 0;
  }
}
