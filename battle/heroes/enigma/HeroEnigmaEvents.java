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
import skadistats.clarity.wire.shared.demo.proto.DemoUserMessages.CUserMsg_ParticleManager;

/** Match-local evidence and event handlers for enigma. */
final class HeroEnigmaEvents {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattleCastIndex castIndex;
  private final BattleStatusInput tablesIn;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleRegions areaRows;
  private final BattleIntervals intervals;
  private final BattleChannelIndex channelRows;
  private final BattleUnitEvents unitFilters;
  private final BattleChannelEvents channelsIn;

  static void install(BattleRegistry registry) {
    new HeroEnigmaEvents(registry);
  }

  private HeroEnigmaEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    castIndex = registry.require(BattleCastIndex.class);
    tablesIn = registry.require(BattleStatusInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    areaRows = registry.require(BattleRegions.class);
    intervals = registry.require(BattleIntervals.class);
    channelRows = registry.require(BattleChannelIndex.class);
    unitFilters = registry.require(BattleUnitEvents.class);
    channelsIn = registry.require(BattleChannelEvents.class);
    registry.require(BattleCycle.class).reset.on("enigma", 0, this::reset);
    registry.require(BattleTableEvents.class).refresh.on("enigma", this::refresh);
    registry.require(BattleTableEvents.class).forget.on("enigma", this::forget);
    registry.require(BattleModifierEvents.class).consume.on("enigma", 50, this::consume);
    registry.require(BattleModifierEvents.class).carrier.on("enigma", this::carrier);
    registry.require(BattleModifierEvents.class).unit.on("enigma", this::unit);
    registry.require(BattleChannelEvents.class).channelStart.on("enigma", this::channelStart);
    registry.require(BattleChannelEvents.class).close.on("enigma", this::close);
    registry.require(BattleChannelEvents.class).mode.on("enigma", this::mode);
    registry.require(BattleUnitEvents.class).spawn.on("enigma", this::spawn);
    registry.require(BattleParticleEvents.class).control.on("enigma", this::control);
    registry.require(BattleTableEvents.class).endAt.on("enigma", this::endAt);
  }

  private static final String MALEFICE = "enigma_malefice";
  private final Map<Integer, Float> targetCreation = new HashMap<>();

  private void reset() {
    targetCreation.clear();
  }

  private boolean refresh(int id, String k, CDOTAModifierBuffTableEntry entry, Modifier old) {
    if (entry != null && ("modifier_enigma_malefice".equals(k)) && entry.hasCreationTime()) {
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

  private boolean consume(Modifier m, int tick, int j) throws IOException {
    if (m.isAura() || m.duration() <= 0) return false;
    int actor = input.slot(m.caster()), target = input.slot(m.parent());
    if (actor < 0 || target < 0) return false;
    String skill =
        switch (m.name()) {
          case "modifier_enigma_malefice" -> MALEFICE;
          case "modifier_stunned" -> MALEFICE;
          default -> null;
        };
    if (skill == null
        || !skill.startsWith(game.heroName(actor) + "_")
        || !rules.enabled(skill)
        || !skill.equals(input.spell(input.entity(m.ability())))) return false;
    timedLink(m, target, actor, skill, tick);
    return true;
  }

  private void carrier(Modifier m, int tick, int j, Cast c, String ability) throws IOException {
    // The modifier's parent must be a selected hero. Do not count
    // illusions, wards, bears or the caster merely standing inside.
    String toggle = m.caster() == m.parent() && !m.isAura() ? rules.toggleSource(m.name()) : null;
    boolean switched =
        toggle != null
            && toggle.equals(input.spell(input.entity(m.ability())))
            && (tick == game.startTick()
                || c != null
                    && c.tick() == tick
                    && c.source() == m.parent()
                    && (c.flags() & 24) == 8
                    && toggle.equals(c.key()));
    if (switched
        || BattleRules.control(m.name())
        || m.isAura() && good(m.aura())
        || m.name().equals("modifier_stunned")
        || m.name().equals("modifier_teleporting")
        || m.name().contains("silence")
        || m.name().endsWith("_root")
        || m.name().endsWith("_hex")
        || m.name().endsWith("_black_king_bar_immune")
        || m.name().endsWith("_active")
        || (c != null
            && c.source() == m.parent()
            && c.source() == m.caster()
            && rules.selfBuff(c.key(), m.name()))) {
      Object[] row =
          a(
              input.now,
              j,
              journal.key(m.name()),
              input.slot(m.caster()),
              m.aura(),
              m.serial(),
              m.parent(),
              m.caster(),
              journal.key(ability),
              -1,
              m.duration(),
              m.ability());
      journal.add(journal.links, row);
      intervals.heroEffects.put(m.serial(), row);
    }
  }

  private void unit(Modifier m, int tick, Cast c, Entity parent, String unit) throws IOException {
    if (c == null || c.source() != m.caster() || input.now - c.time() > 4500) return;
    boolean thinker =
        "npc_dota_thinker".equals(unit)
            || (unit == null
                && m.name().endsWith("_thinker")
                && BattleRules.sameCast(c.key(), m.name()));
    if (!thinker) {
      // An inherited buff can be attached before the summon's own
      // creation callback. It must never claim the unit's lifetime.
      String specific = input.definition(parent);
      if (BattleRules.ward(specific) || unitFilters.distinct(specific)) return;
      String creator = rules.summon(unit, specific);
      if (creator != null
          ? !creator.equals(c.key())
          : !BattleRules.mapObject(c.key(), unit, m.name())) return;
      if (handle(game.reference(parent, "m_hOwnerEntity")) != m.caster()) return;
    }
    // The last few units of a short throw are still in flight.
    int start = Math.abs(c.time() - input.now) <= 70 ? c.time() : input.now;
    Area old = areaRows.active.get(m.parent());
    if (old != null) {
      if (old.cast == c && m.name().equals("modifier_kill") && m.duration() > 0)
        old.normal = m.duration();
      return;
    }
    int evidence = BattleRules.ENTITY;
    if (!thinker) evidence |= BattleRules.SUMMON;
    // Unit-bound objects live until their own removal. Auxiliary
    // modifiers (e.g. health pips) need not live for the whole spell.
    int serial = thinker ? m.serial() : 0;
    if (c.key().equals("enigma_black_hole")
        && !m.name().equals("modifier_enigma_black_hole_thinker")) return;
    if (rules.auxiliary(c.key(), m.name())) return;
    Area z = areaRows.begin(c, m.parent(), serial, start, m.duration(), position(parent), evidence);
    areaRows.active.put(m.parent(), z);
  }

  private int pullEnd(int from, Packet first, Packet last, Cast cast) {
    int duration = last.time() - first.time(),
        normal = BattleCatalog.channel(cast.key(), cast.level());
    // The sampled pause flag can include both transition packets. Use
    // the rules counter when it is available and consistent with elapsed
    // ticks, retaining both raw endpoints for a differential audit.
    int span = last.tick() - first.tick(), paused = last.paused() - first.paused();
    if (first.paused() >= 0 && paused > 0 && paused <= span) {
      int measured = (int) Math.round((span - paused) * game.tickMs());
      if (Math.abs(measured - duration) <= 2 * game.tickMs() + 1) duration = measured;
    }
    if (normal > 0 && Math.abs(duration - normal) <= game.tickMs() + 1) duration = normal;
    return from + duration;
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
    channelRows.openChannels.put(id, new Channel(c.time(), c, normal, null, input.packet()));
  }

  private void close(int handle, Channel ch) throws IOException {
    boolean pull = "enigma_black_hole".equals(ch.cast().key()) && rules.enabled(ch.cast().key());
    Packet last = pull ? input.packet() : null;
    int end = pull ? pullEnd(ch.start(), ch.packetStart(), last, ch.cast()) : input.now;
    if (end <= ch.start()) return;
    Point dest = null;
    if (pull)
      journal.add(
          journal.channels,
          ch.start(),
          end,
          ch.cast().id(),
          ch.normal(),
          handle,
          0,
          0,
          0,
          ch.packetStart().time(),
          input.now,
          last.tick() - ch.packetStart().tick(),
          ch.packetStart().paused() >= 0 ? last.paused() - ch.packetStart().paused() : -1);
    else
      journal.add(
          journal.channels, ch.start(), end, ch.cast().id(), ch.normal(), handle, x(dest), y(dest));
  }

  private void mode(int handle, int source, int j, int tick, String k, Entity button)
      throws IOException {
    if (k == null || handle(input.findButton(game.hero(j), k)) != handle) return;
    if (p(button, "m_bAutoCastState") instanceof Boolean on)
      journal.add(
          journal.actions, input.now, journal.key(k), j, source, handle, on ? 1 : 0, -1, tick, 0);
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
      if (i == 2 && v.getX() == v.getY()) p.width = v.getX();
      if (i == 2 && p.name.equals("enigma_blackhole_target")) p.origin = world(v.getX(), v.getY());
      if (i == BattleRules.radiusPoint(p.name)) {
        p.rx = v.getX();
        p.ry = v.getY();
        p.rz = v.getZ();
      }
    } else if (m.hasUpdateParticleEnt()) {
      var cp = m.getUpdateParticleEnt();
      if (cp.getControlPoint() == 1) {
        p.victim = cp.getEntityHandle();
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
    intervals.register("enigma", m);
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
}
