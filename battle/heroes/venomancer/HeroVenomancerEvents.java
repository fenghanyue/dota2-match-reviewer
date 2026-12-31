package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.wire.dota.common.proto.DOTAModifiers.CDOTAModifierBuffTableEntry;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;

/** Match-local evidence and event handlers for venomancer. */
final class HeroVenomancerEvents {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattleCastIndex castIndex;
  private final BattleStatusInput tablesIn;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleParticles effects;
  private final BattleRegions areaRows;
  private final BattleFlightIndex travel;
  private final BattleAttributes traits;

  static void install(BattleRegistry registry) {
    new HeroVenomancerEvents(registry);
  }

  private HeroVenomancerEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    castIndex = registry.require(BattleCastIndex.class);
    tablesIn = registry.require(BattleStatusInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    effects = registry.require(BattleParticles.class);
    areaRows = registry.require(BattleRegions.class);
    travel = registry.require(BattleFlightIndex.class);
    traits = registry.require(BattleAttributes.class);
    registry.require(BattleRegions.class).register("venomancer", Region::new);
    registry.require(BattleObjectEvents.class).beforeUnits.on("venomancer", 10, this::beforeUnits);
    registry.require(BattleCompletion.class).lateStatuses.on("venomancer", 10, this::lateStatuses);
    registry.require(BattleCycle.class).reset.on("venomancer", 0, this::reset);
    registry.require(BattleTableEvents.class).refresh.on("venomancer", this::refresh);
    registry.require(BattleTableEvents.class).forget.on("venomancer", this::forget);
    registry.require(BattleCompletion.class).lastTracked.on("venomancer", 0, this::lastTracked);
    registry.require(BattleObjectEvents.class).tracked.on("venomancer", 0, this::tracked);
    registry.require(BattleUnitEvents.class).independent.on("venomancer", this::independent);
    registry.require(BattleUnitEvents.class).opening.on("venomancer", this::opening);
    registry.require(BattleUnitEvents.class).dedicated.on("venomancer", this::dedicated);
    registry.require(BattleUnitEvents.class).spawn.on("venomancer", this::spawn);
    registry.require(BattleLinearEvents.class).open.on("venomancer", this::open);
    registry.require(BattleLinearEvents.class).stop.on("venomancer", this::stop);
    registry.require(BattleLinearEvents.class).clip.on("venomancer", this::clip);
  }

  private final List<Object[]> plagueWards = new ArrayList<>();

  private int plagueHero(Entity unit) {
    int target = input.slot(handle(unit));
    if (target >= 0) return target;
    if (!"meepo".equals(game.unitName(unit))
        || !Boolean.TRUE.equals(ReplayFields.p(unit, "m_bIsClone"))
        || !Boolean.FALSE.equals(ReplayFields.p(unit, "m_bIsIllusion"))) return -1;
    int owner = input.ownerSlot(unit);
    return owner >= 0 && "meepo".equals(game.heroName(owner)) ? owner : -1;
  }

  private void plagueWard(Entity ward, int tick) {
    int actor = input.ownerSlot(ward), h = ward.getHandle();
    if (actor < 0
        || endedUnit(h)
        || !Objects.equals(game.team(actor), integer(n(ward, "m_iTeamNum"), 0))) return;
    int owner = handle(game.hero(actor)), trigger = 0, duration = 0;
    if (owner != handle(game.reference(ward, "m_hOwnerEntity"))) return;
    Cast manual = castIndex.closest(PLAGUE_WARD, owner, 0, 100);
    if (manual != null && manual.tick() != tick) manual = null;
    Cast gale = null;
    // Require a Shard cast, a fresh modifier on an enemy hero using
    // that exact ability, and the new ward in the same packet.
    for (Modifier m : tablesIn.pendingMods) {
      if (m.caster() != owner) continue;
      if (m.parent() == h && m.name().equals("modifier_kill") && m.duration() > 0)
        duration = m.duration();
      if (!("modifier_" + GALE).equals(m.name()) || !rules.enabled(GALE)) continue;
      Cast c = castIndex.byAbility.get(m.ability());
      if (c == null
          || !GALE.equals(c.key())
          || c.source() != owner
          || (c.flags() & 4) == 0
          || input.now - c.time() > 1500) continue;
      Entity unit = input.entity(m.parent());
      if (plagueHero(unit) < 0 || !galeContact(m.parent())) continue;
      if (gale != null && (gale != c || trigger != m.parent())) {
        trigger = 0;
        break;
      }
      gale = c;
      trigger = m.parent();
    }
    Cast cause = gale == null ? manual : manual == null ? gale : null;
    // A real ward at the horn or a simultaneous ambiguous placement
    // has a lifetime but no attributable spell cast.
    if (cause == null)
      cause =
          new Cast(
              -1, input.now, tick, PLAGUE_WARD, actor, owner, 0, 0, 0, 0, 0, null, 0, null, null);
    int start = manual == cause ? manual.time() : input.now;
    Area z =
        areaRows.begin(
            cause, h, 0, start, duration, position(ward), BattleRules.ENTITY | BattleRules.SUMMON);
    z.bindingName = journal.key(PLAGUE_UNIT);
    if (cause == gale && z instanceof Region observed) observed.plagueTrigger = trigger;
    areaRows.active.put(h, z);
  }

  private static final String GALE = "venomancer_venomous_gale",
      PLAGUE = "venomancer_noxious_plague",
      PLAGUE_WARD = "venomancer_plague_ward",
      PLAGUE_UNIT = "npc_dota_" + PLAGUE_WARD;
  private final List<Object[]> venomancerStates = new ArrayList<>();

  private static int venomKind(String name) {
    if (name == null) return -1;
    return switch (name) {
      case "modifier_" + PLAGUE + "_primary" -> 0;
      case "modifier_" + PLAGUE + "_contagious" -> 1;
      case "modifier_" + PLAGUE + "_secondary" -> 2;
      case "modifier_" + GALE -> 3;
      default -> -1;
    };
  }

  // Noxious Plague can transfer Gale's remaining duration. Only a
  // projectile collision has the separate, victim-bound impact effect.
  private boolean galeContact(int h) {
    for (Particle p : effects.particles.values())
      if (p.age == 0 && p.owner == h && (GALE + "_impact").equals(p.name)) return true;
    return false;
  }

  private void updateVenomancer() throws IOException {
    for (Modifier m : tablesIn.pendingMods) {
      int kind = venomKind(m.name());
      if (kind < 0 || tablesIn.endedMods.contains(m.serial()) || endedUnit(m.parent())) continue;
      String skill = kind == 3 ? GALE : PLAGUE;
      int actor = input.slot(m.caster()), target = input.slot(m.parent());
      if (actor < 0
          || !rules.enabled(skill)
          || !skill.equals(input.spell(input.entity(m.ability())))) continue;
      Entity unit = input.entity(m.parent());
      if (Objects.equals(game.team(actor), integer(n(unit, "m_iTeamNum"), 0))) continue;
      boolean copy = target < 0;
      if (copy) target = plagueHero(unit);
      // Gale only needs hero contacts. For Plague, non-hero units
      // can be the actual source of the following volley.
      if (kind == 3 && (target < 0 || !galeContact(m.parent()))) continue;
      // Creation belongs to this serial, even when several Meepos
      // share a combat-log name or two ticks arrive in one packet.
      Float creation = targetCreation.get(m.serial());
      int at = creation == null ? input.now : millis(creation - game.startTime());
      if (at > input.now || at < 0 || input.now - at > 70) at = input.now;
      TrackedDebuff state = new TrackedDebuff(venomancerStates, m, kind, target, actor, copy, at);
      TrackedDebuff prior = trackedDebuffs.put(m.serial(), state);
      if (prior != null) prior.close(input.now);
      state.sample();
    }
  }

  private final class Region extends Area {
    private int plagueTrigger;

    Region(Cast cast, int parent, int serial, int start, int duration, Point center, int flags) {
      super(
          game.profile,
          "venomancer",
          input.now,
          cast,
          parent,
          serial,
          start,
          duration,
          center,
          flags);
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
      if ((cast.id() < 0 && PLAGUE_WARD.equals(cast.key()))
          || (GALE.equals(cast.key()) && (evidence & BattleRules.SUMMON) != 0)) {
        trimAfter(changes, 4, end - 1);
        journal.add(
            plagueWards,
            from,
            end,
            cast.id(),
            cast.slot(),
            parent,
            center.ix(),
            center.iy(),
            normal,
            firstMask,
            plagueTrigger,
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

  private void beforeUnits(int tick) throws IOException {
    updateVenomancer();
  }

  private void lateStatuses(Map<String, Object> out) throws IOException {
    if (!venomancerStates.isEmpty()
        || game.heroNames().contains("venomancer") && rules.enabled(PLAGUE))
      out.put("venomancerStates", venomancerStates);
    if (!plagueWards.isEmpty()) out.put("plagueWards", plagueWards);
  }

  private final Map<Integer, Float> targetCreation = new HashMap<>();

  private void reset() {
    trackedDebuffs.clear();
    targetCreation.clear();
  }

  private boolean refresh(int id, String k, CDOTAModifierBuffTableEntry entry, Modifier old) {
    if (entry != null
        && ("modifier_#PLAGUE#_primary".equals(k)
            || "modifier_#PLAGUE#_contagious".equals(k)
            || "modifier_#PLAGUE#_secondary".equals(k)
            || "modifier_#GALE#".equals(k))
        && entry.hasCreationTime()) {
      Float before = targetCreation.put(entry.getSerialNum(), entry.getCreationTime());
      // Refresh of an existing entity can keep its serial. A newer
      // creation time, not a stack packet, restarts the advertised clock.
      if (old != null
          && old.serial() == entry.getSerialNum()
          && old.parent() == entry.getParent()
          && before != null
          && entry.getCreationTime() > before + .01f
          && entry.hasDuration()) {
        Modifier refreshed =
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
        tablesIn.modifiers.put(id, refreshed);
        tablesIn.pendingMods.add(refreshed);
        return true;
      }
    }
    return false;
  }

  private void forget(Modifier old) {
    targetCreation.remove(old.serial());
  }

  private final Map<Integer, TrackedDebuff> trackedDebuffs = new LinkedHashMap<>();

  // A modifier on an unselected Meepo or another carrier needs a
  // separate position and vision stream. Never borrow a roster path.
  private final class TrackedDebuff {
    final Modifier m;
    final List<Object[]> rows;
    final int from, kind, target, actor, targetMask, sourceMask;
    final boolean copy;
    final List<Integer> track = new ArrayList<>();

    TrackedDebuff(
        List<Object[]> rows, Modifier m, int kind, int target, int actor, boolean copy, int start) {
      this.rows = rows;
      from = start;
      this.m = m;
      this.kind = kind;
      this.target = target;
      this.actor = actor;
      this.copy = copy;
      targetMask = input.mask(input.entity(m.parent()));
      sourceMask = input.mask(input.entity(m.caster()));
    }

    void sample() throws IOException {
      if (!copy) return;
      Entity unit = input.entity(m.parent());
      Point point = position(unit);
      int x = x(point), y = y(point), vis = input.mask(unit), n = track.size();
      if (point == null
          || n > 0 && track.get(n - 3) == x && track.get(n - 2) == y && track.get(n - 1) == vis)
        return;
      journal.point();
      track.add(n == 0 ? from : input.now);
      track.add(x);
      track.add(y);
      track.add(vis);
    }

    void close(int end) throws IOException {
      trimAfter(track, 4, end - 1);
      if (end <= from || copy && track.isEmpty()) return;
      Object[] row =
          a(
              from,
              end,
              kind,
              target,
              actor,
              m.parent(),
              m.serial(),
              m.duration(),
              targetMask,
              sourceMask,
              copy ? 1 : 0,
              track);
      if (rows == venomancerStates) {
        row = Arrays.copyOf(row, 13);
        row[12] = m.ability();
      }
      journal.add(rows, row);
    }
  }

  private void lastTracked() throws IOException {
    for (TrackedDebuff state : trackedDebuffs.values()) state.close(input.now + 1);
  }

  private void tracked(int tick) throws IOException {
    for (var it = trackedDebuffs.values().iterator(); it.hasNext(); ) {
      TrackedDebuff state = it.next();
      if (tablesIn.endedMods.contains(state.m.serial()) || endedUnit(state.m.parent())) {
        int end = input.now;
        if (state.rows == venomancerStates
            && state.m.duration() > 0
            && Math.abs(input.now - state.from - state.m.duration()) <= 1)
          end = Math.min(input.now, state.from + state.m.duration());
        state.close(end);
        it.remove();
      } else state.sample();
    }
  }

  private boolean independent(String unit) {
    return PLAGUE_UNIT.equals(unit) && rules.enabled(PLAGUE_WARD);
  }

  private boolean opening(String type) {
    return type.equals("CDOTA_BaseNPC_Venomancer_PlagueWard");
  }

  private boolean dedicated(String specific, Entity e, int tick) throws IOException {
    if (PLAGUE_UNIT.equals(specific) && rules.enabled(PLAGUE_WARD)) {
      plagueWard(e, tick);
      return true;
    }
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

  private void open(Linear l) throws IOException {
    Cast cast = lineCast(l);
    String k = cast == null ? rules.linear(l.resource()) : cast.key();
    if (k == null) {
      journal.unknown("linearNoSpell", l.resource(), game.unitName(input.entity(l.source())));
      return;
    }
    int actor = input.slot(l.source());
    if (travel.linear.size() > 4096) {
      journal.note("linearOverflow");
      return;
    }
    BattleRules.Width width = cast == null ? null : rules.width(k, l.distance());
    int bonus = width == null ? 0 : traits.areaBonus(cast);
    if (width != null
        && GALE.equals(k)
        && !(l.fowRadius() > 0 && Math.abs(l.fowRadius() - (width.near() + bonus)) <= 1))
      width = null;
    Object[] line =
        a(
            input.now,
            0,
            journal.key(k),
            actor,
            -1,
            2,
            cast == null ? -1 : cast.id(),
            l.source(),
            0,
            l.id(),
            l.origin().x(),
            l.origin().y(),
            l.vx(),
            l.vy(),
            l.ax(),
            l.ay(),
            l.distance(),
            l.maxSpeed(),
            width == null ? 0 : width.near() + bonus,
            width == null ? 0 : width.far() + bonus);
    travel.linearSources.put(l.id(), "venomancer");
    if (travel.linear.put(l.id(), line) != null) journal.note("linearReuse");
  }

  private void stop(int h, Object[] row) throws IOException {
    if (row != null && (int) row[0] <= input.now) {
      // A same-tick destroy still proves a launch. A zero length
      // interval must not invent visible travel or a hit.
      row[1] = input.now;
      journal.add(journal.flights, row);
    }
  }

  private void clip(Object[] f) throws IOException {
    Object[] row = Arrays.copyOf(f, 21);
    row[1] = input.now + 1;
    row[20] = BattleRules.CLIPPED;
    journal.add(journal.flights, row);
  }

  private Cast lineCast(Linear l) {
    return matchResource(l.resource(), l.source(), 3500);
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

  private boolean endedUnit(int h) {
    return tablesIn.deleted.contains(h) || integer(n(input.entity(h), "m_iHealth"), 0) <= 0;
  }
}
