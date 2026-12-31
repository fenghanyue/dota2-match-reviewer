package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.wire.shared.demo.proto.DemoUserMessages.CUserMsg_ParticleManager;

/** Match-local evidence and event handlers for riki. */
final class HeroRikiEvents {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattlePositions actors;
  private final BattleCastIndex castIndex;
  private final BattleStatusInput tablesIn;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleParticles effects;
  private final BattleRegions areaRows;
  private final BattleChannelIndex channelRows;
  private final BattleAttributes traits;
  private final BattleChannelEvents channelsIn;

  static void install(BattleRegistry registry) {
    new HeroRikiEvents(registry);
  }

  private HeroRikiEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    actors = registry.require(BattlePositions.class);
    castIndex = registry.require(BattleCastIndex.class);
    tablesIn = registry.require(BattleStatusInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    effects = registry.require(BattleParticles.class);
    areaRows = registry.require(BattleRegions.class);
    channelRows = registry.require(BattleChannelIndex.class);
    traits = registry.require(BattleAttributes.class);
    channelsIn = registry.require(BattleChannelEvents.class);
    registry.require(BattleAttributes.class).measure.on("riki", this::measure);
    registry.require(BattleReleases.class).observe.on("riki", this::observe);
    registry.require(BattleCycle.class).reset.on("riki", 0, this::reset);
    registry.require(BattleCompletion.class).openBeforeAreas.on("riki", 40, this::openBeforeAreas);
    registry.require(BattleChannelEvents.class).ongoing.on("riki", this::ongoing);
    registry.require(BattleChannelEvents.class).channelStart.on("riki", this::channelStart);
    registry.require(BattleChannelEvents.class).close.on("riki", this::close);
    registry.require(BattleChannelEvents.class).mode.on("riki", this::mode);
    registry.require(BattleParticleEvents.class).control.on("riki", this::control);
  }

  private static final String RIKI_BLINK = "riki_blink_strike", TRICKS = "riki_tricks_of_the_trade";

  private boolean riki(Cast c) {
    return c.slot() >= 0
        && "riki".equals(game.heroName(c.slot()))
        && (c.flags() & (1 | 32 | 256)) == 0
        && rules.enabled(c.key());
  }

  static int blinkTarget(int flags, boolean selected, int team, int ownTeam, String unit) {
    if ((flags & 128) != 0) return 5;
    if (selected && (team == 2 || team == 3)) return team == ownTeam ? 2 : 1;
    if ("npc_dota_creep_lane".equals(unit) || "npc_dota_creep_siege".equals(unit)) return 3;
    if ("npc_dota_creep_neutral".equals(unit)
        || "npc_dota_roshan".equals(unit)
        || "npc_dota_miniboss".equals(unit)) return 4;
    return 6;
  }

  private void rikiBlink(Cast c, Entity unit) throws IOException {
    // CP0 is the departure. CP1 binds the arriving hero and can precede
    // the next movement sample. CP3 identifies the unit jumped to.
    if (c.origin() == null || actors.previousHeroHandle[c.slot()] != c.source()) return;
    for (Particle p : effects.particles.values()) {
      if (p.age != 0
          || p.used
          || !RIKI_BLINK.equals(p.name)
          || p.caster != c.source()
          || p.victim != c.source()
          || !good(p.chain)
          || p.origin == null
          || p.end == null
          || p.origin.distance(p.end) <= 1
          || p.origin.distance(c.origin()) <= 1) continue;
      Entity target = input.entity(p.chain);
      int team = integer(n(target, "m_iTeamNum"), 0);
      int kind =
          blinkTarget(
              c.flags(),
              input.slot(p.chain) >= 0,
              team,
              integer(n(unit, "m_iTeamNum"), 0),
              game.unitName(target));
      actors.instantCuts.add(c.slot());
      actors.paths[c.slot()].at(c.time(), p.end, input.mask(unit), true);
      journal.add(
          journal.moves,
          c.time(),
          c.time(),
          c.id(),
          c.slot(),
          x(p.origin),
          y(p.origin),
          x(p.end),
          y(p.end),
          actors.previousHeroMask[c.slot()] & input.mask(unit),
          team,
          p.chain,
          kind);
      p.used = true;
      return;
    }
  }

  private final Map<Integer, Area> tricksAreas = new HashMap<>();

  private int startTricks(Cast c, int normal) {
    // The cast particle can be at the clicked point while the actual
    // field is displaced by collision resolution. Match CP0 against
    // the phased caster: its same-packet position can be just over
    // four units past CP0. Still require the measured CP1 radius.
    Modifier phase = null, host = null;
    for (Modifier m : tablesIn.pendingMods)
      if (m.caster() == c.source() && m.ability() == c.ability() && !m.isAura()) {
        if ("modifier_riki_tricks_of_the_trade_phase".equals(m.name())
            && m.parent() == c.source()
            && m.duration() > 0) phase = m;
        if ("modifier_riki_tricks_of_the_trade_speed".equals(m.name()) && m.parent() != c.source())
          host = m;
      }
    if (phase == null) return normal;
    actors.instantCuts.add(c.slot());
    boolean follow =
        host != null
            && (c.flags() & 2) != 0
            && host.parent() == c.target()
            && Objects.equals(
                integer(n(input.entity(host.parent()), "m_iTeamNum"), 0), game.team(c.slot()));
    if (!follow && (host != null || good(c.target()) && c.target() != c.source()))
      return phase.duration();
    int parent = follow ? host.parent() : c.source();
    for (Particle p : effects.particles.values()) {
      if (p.age != 0
          || p.used
          || !"riki_tricks".equals(p.name)
          || p.caster != c.source()
          || p.origin == null
          || c.origin() == null
          || p.origin.distance(c.origin()) > 5) continue;
      int size = rules.size(c.key(), p.name, traits.radius(c), p.rx, p.ry, p.rz);
      if (size <= 0) continue;
      int proof =
          BattleRules.ENTITY | BattleRules.PARTICLE | BattleRules.SIZE | BattleRules.SPECIAL;
      Area z =
          areaRows.begin(
              c,
              parent,
              phase.serial(),
              c.time(),
              phase.duration(),
              p.origin,
              proof | (follow ? BattleRules.FOLLOW : 0));
      z.radius = z.expected = size;
      z.measured = p.rx;
      z.residual = Math.round(p.origin.distance(c.origin()) * 1000);
      z.firstMask = input.mask(input.entity(parent));
      z.peer = follow ? host.serial() : 0;
      tricksAreas.put(c.ability(), z);
      // The generic point-order pass runs later in this packet.
      p.used = true;
      p.dirty = false;
      break;
    }
    return phase.duration();
  }

  private int measure(Cast c) {
    if (c.radius() == 0 || !rules.enabled(c.key())) return c.radius();
    int bonus = traits.areaBonus(c);
    // Dezun Bloodrite amplifies the learned radius, including Smoke's
    // talent. Both fields must still match their measured particle CP.
    if ((TRICKS.equals(c.key()) || "riki_smoke_screen".equals(c.key()))
        && riki(c)
        && "dezun_bloodrite"
            .equals(
                game.entityKey(
                    game.reference(input.entity(c.source()), "m_hItems." + SHORT[16]), "item")))
      return Math.round((c.radius() + bonus) * 1.2f);
    return c.radius() + bonus;
  }

  private Point observe(Cast c, Log l, Entity unit, Point start) throws IOException {
    if (RIKI_BLINK.equals(c.key()) && riki(c)) rikiBlink(c, unit);
    return start;
  }

  private void reset() {
    tricksAreas.clear();
  }

  private void openBeforeAreas() throws IOException {
    for (Channel ch : channelRows.openChannels.values())
      if (TRICKS.equals(ch.cast().key()) && riki(ch.cast()) && input.now >= ch.start()) {
        Area z = tricksAreas.get(ch.cast().ability());
        if (z != null) {
          z.evidence |= BattleRules.CLIPPED;
          z.finish(input.now + 1);
        }
        journal.add(
            journal.channels,
            ch.start(),
            input.now + 1,
            ch.cast().id(),
            ch.normal(),
            ch.cast().ability(),
            0,
            0,
            -3);
      }
  }

  private void ongoing(int id, Channel ch) throws IOException {
    if (TRICKS.equals(ch.cast().key())) {
      Area z = tricksAreas.get(id);
      if (z != null) {
        if (tablesIn.endedMods.contains(z.serial)
            || endedUnit(ch.cast().source())
            || z.peer != 0 && (tablesIn.endedMods.contains(z.peer) || endedUnit(z.parent))) {
          channelsIn.channelEnd(id);
          return;
        }
        if (z.peer != 0) z.sample();
      }
    }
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
    if (TRICKS.equals(k) && riki(c) && c.tick() == tick) normal = startTricks(c, normal);
    channelRows.openChannels.put(id, new Channel(c.time(), c, normal, null, input.packet()));
  }

  private void close(int handle, Channel ch) throws IOException {
    if (TRICKS.equals(ch.cast().key()) && riki(ch.cast())) {
      // The last slash can leave a particle behind after a cancel.
      Area z = tricksAreas.remove(handle);
      if (z != null) z.finish(input.now);
      actors.instantCuts.add(ch.cast().slot());
    }
    int end = input.now;
    if (end <= ch.start()) return;
    Point dest = null;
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
      if (i == BattleRules.radiusPoint(p.name)) {
        p.rx = v.getX();
        p.ry = v.getY();
        p.rz = v.getZ();
      }
    } else if (m.hasUpdateParticleEnt()) {
      var cp = m.getUpdateParticleEnt();
      if (cp.getControlPoint() == 1) {
        p.victim = cp.getEntityHandle();
        if (RIKI_BLINK.equals(p.name) && cp.hasFallbackPosition()) {
          var v = cp.getFallbackPosition();
          p.end = world(v.getX(), v.getY());
        }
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

  private boolean endedUnit(int h) {
    return tablesIn.deleted.contains(h) || integer(n(input.entity(h), "m_iHealth"), 0) <= 0;
  }
}
