package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;
import skadistats.clarity.wire.shared.demo.proto.DemoUserMessages.CUserMsg_ParticleManager;

/** Match-local evidence and event handlers for pudge. */
final class HeroPudgeEvents {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattlePositions actors;
  private final BattleCastIndex castIndex;
  private final BattleStatusInput tablesIn;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleLinkIndex beams;
  private final BattleMotionIndex forceIndex;
  private final BattleChannelIndex channelRows;
  private final BattleChannelEvents channelsIn;

  static void install(BattleRegistry registry) {
    new HeroPudgeEvents(registry);
  }

  private HeroPudgeEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    actors = registry.require(BattlePositions.class);
    castIndex = registry.require(BattleCastIndex.class);
    tablesIn = registry.require(BattleStatusInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    beams = registry.require(BattleLinkIndex.class);
    forceIndex = registry.require(BattleMotionIndex.class);
    channelRows = registry.require(BattleChannelIndex.class);
    channelsIn = registry.require(BattleChannelEvents.class);
    registry.require(BattleCycle.class).reset.on("pudge", 0, this::reset);
    registry.require(BattleObjectEvents.class).afterSampling.on("pudge", 30, this::afterSampling);
    registry
        .require(BattleCompletion.class)
        .openAfterFlights
        .on("pudge", 10, this::openAfterFlights);
    registry.require(BattleModifierEvents.class).move.on("pudge", this::move);
    registry.require(BattleChannelEvents.class).channelStart.on("pudge", this::channelStart);
    registry.require(BattleChannelEvents.class).close.on("pudge", this::close);
    registry.require(BattleChannelEvents.class).mode.on("pudge", this::mode);
    registry.require(BattleControllerEvents.class).ended.on("pudge", this::ended);
    registry.require(BattleParticleEvents.class).create.on("pudge", this::create);
    registry.require(BattleParticleEvents.class).existing.on("pudge", 0, this::existing);
    registry.require(BattleParticleEvents.class).control.on("pudge", this::control);
  }

  private static final class Hook {
    final int id;
    int caster, seenTick = -1, startTime = -1, turnTime = -1, victim;
    Cast cast;
    Point origin, maxEnd, catchPoint, returnAnchor;
    float speed, maxDist, width;
    boolean caught, turned, dropped, dropEmitted, ended, outEmitted;

    Hook(int id, int caster) {
      this.id = id;
      this.caster = caster;
    }
  }

  private final Map<Integer, Hook> hooks = new LinkedHashMap<>();
  private final Set<Integer> usedHookCasts = new HashSet<>();

  private void emitHookLeg(
      Hook h,
      int from,
      int end,
      Point start,
      Point dest,
      int targetSlot,
      int targetHandle,
      int width,
      boolean clipped)
      throws IOException {
    double dx = dest.x() - start.x(), dy = dest.y() - start.y(), dist = Math.hypot(dx, dy);
    float spd = h.speed > 0 ? h.speed : 1600f;
    float legDist = width > 0 && !h.caught && h.maxDist > 0 ? h.maxDist : (float) dist;
    float velSpd =
        width == 0 && end > from && dist > 0 ? (float) (dist / ((end - from) / 1000.0)) : spd;
    float vx = dist > 0 ? (float) (dx / dist * velSpd) : 0f,
        vy = dist > 0 ? (float) (dy / dist * velSpd) : 0f;
    if (clipped) {
      journal.add(
          journal.flights,
          from,
          end,
          journal.key("pudge_meat_hook"),
          h.cast.slot(),
          targetSlot,
          2,
          h.cast.id(),
          h.cast.source(),
          targetHandle,
          h.id,
          start.x(),
          start.y(),
          vx,
          vy,
          0,
          0,
          legDist,
          spd,
          width,
          width,
          BattleRules.CLIPPED);
    } else {
      journal.add(
          journal.flights,
          from,
          end,
          journal.key("pudge_meat_hook"),
          h.cast.slot(),
          targetSlot,
          2,
          h.cast.id(),
          h.cast.source(),
          targetHandle,
          h.id,
          start.x(),
          start.y(),
          vx,
          vy,
          0,
          0,
          legDist,
          spd,
          width,
          width);
    }
  }

  // Meat Hook emits one pudge_meathook particle per cast with exact CP2
  // (speed, maxDist, latchWidth), switching CP1 to the caught entity (CP5=1)
  // or back to the caster on miss, and destroying on return completion.
  private void updateHooks(int tick) throws IOException {
    for (var it = hooks.values().iterator(); it.hasNext(); ) {
      Hook h = it.next();
      if (h.seenTick < 0) h.seenTick = tick;
      if (h.cast == null) {
        for (Iterator<Cast> ci = castIndex.recent.descendingIterator(); ci.hasNext(); ) {
          Cast c = ci.next();
          if (tick - c.tick() > 2) break;
          if ("pudge_meat_hook".equals(c.key())
              && c.source() == h.caster
              && !usedHookCasts.contains(c.id())) {
            h.cast = c;
            usedHookCasts.add(c.id());
            h.startTime = Math.max(c.time(), input.now);
            if (h.origin == null) h.origin = c.origin();
            break;
          }
        }
        if (h.cast == null) {
          if (h.ended || tick - h.seenTick > 3) it.remove();
          continue;
        }
      }
      if (h.origin == null || h.maxEnd == null) {
        if (h.ended || tick - h.seenTick > 120) it.remove();
        continue;
      }
      if (h.turned && !h.outEmitted) {
        h.outEmitted = true;
        h.turnTime = Math.max(h.startTime, input.now);
        Entity vent = h.caught ? input.entity(h.victim) : null;
        int vSlot = h.caught ? input.slot(h.victim) : -1;
        if (h.caught) {
          if (h.catchPoint == null) h.catchPoint = position(vent);
          if (h.catchPoint == null) {
            double dx = h.maxEnd.x() - h.origin.x(),
                dy = h.maxEnd.y() - h.origin.y(),
                len = Math.hypot(dx, dy);
            double tr =
                Math.min(
                    h.maxDist > 0 ? h.maxDist : len,
                    (h.speed > 0 ? h.speed : 1600f) * (h.turnTime - h.startTime) / 1000.0);
            h.catchPoint =
                len > 0
                    ? new Point(
                        (float) (h.origin.x() + dx / len * tr),
                        (float) (h.origin.y() + dy / len * tr))
                    : h.origin;
          }
        } else {
          h.catchPoint = h.maxEnd;
        }
        int w = h.width > 0 ? Math.round(h.width) : 100;
        boolean instant = h.ended && input.now <= h.turnTime;
        emitHookLeg(
            h,
            h.startTime,
            h.turnTime,
            h.origin,
            h.maxEnd,
            instant && h.caught ? vSlot : -1,
            instant && h.caught ? h.victim : 0,
            w,
            false);
        if (h.caught && h.catchPoint != null) {
          int vis = vent != null ? input.mask(vent) : input.mask(input.entity(h.caster));
          int proof = BattleRules.INSTANT | BattleRules.PARTICLE | BattleRules.SPECIAL;
          String tag = null;
          if (vSlot < 0 && vent != null) {
            if ("CDOTA_Item_Rune".equals(name(vent))) tag = "dota_item_rune";
            else {
              String u = game.unitName(vent);
              if (u != null && u.matches("[a-z0-9_]{1,96}")) tag = u;
            }
          }
          if (tag != null) {
            journal.add(
                journal.regions,
                h.turnTime,
                h.turnTime,
                h.cast.id(),
                h.victim,
                h.catchPoint.x(),
                h.catchPoint.y(),
                0,
                0,
                vis,
                proof,
                h.turnTime,
                List.of(),
                List.of(),
                0,
                h.turnTime,
                0,
                0,
                0,
                h.turnTime,
                -1,
                0,
                0,
                input.now,
                input.now,
                -1,
                journal.key(tag));
          } else {
            journal.add(
                journal.regions,
                h.turnTime,
                h.turnTime,
                h.cast.id(),
                h.victim,
                h.catchPoint.x(),
                h.catchPoint.y(),
                0,
                0,
                vis,
                proof,
                h.turnTime,
                List.of(),
                List.of(),
                0,
                h.turnTime,
                0,
                0,
                0,
                h.turnTime,
                -1,
                0,
                0,
                input.now,
                input.now,
                -1);
          }
          Modifier hookMod = null;
          for (Modifier m : tablesIn.pendingMods) {
            if ("modifier_pudge_meat_hook".equals(m.name())
                && m.parent() == h.victim
                && m.caster() == h.caster
                && m.ability() == h.cast.ability()
                && !tablesIn.endedMods.contains(m.serial())) {
              hookMod = m;
              break;
            }
          }
          if (hookMod != null) {
            if (h.cast.slot() >= 0 && h.victim != h.cast.source() && vSlot != h.cast.slot())
              beams.legs.put(
                  hookMod.serial(),
                  new DragLeg(h.cast, h.victim, vSlot, 0, hookMod.serial(), h.turnTime, tick));
            if (vSlot >= 0)
              forceIndex.forced.put(
                  hookMod.serial(), new Motion(h.cast, vSlot, h.turnTime, h.catchPoint, vis, null));
          }
        }
      }
      if (h.dropped && !h.dropEmitted && h.outEmitted && !h.ended && input.now > h.turnTime) {
        h.dropEmitted = true;
        Point anchor = h.returnAnchor != null ? h.returnAnchor : h.origin;
        double dx = anchor.x() - h.catchPoint.x(),
            dy = anchor.y() - h.catchPoint.y(),
            len = Math.hypot(dx, dy);
        double tr =
            Math.min(len, (h.speed > 0 ? h.speed : 1600f) * (input.now - h.turnTime) / 1000.0);
        Point mid =
            len > 0
                ? new Point(
                    (float) (h.catchPoint.x() + dx / len * tr),
                    (float) (h.catchPoint.y() + dy / len * tr))
                : h.catchPoint;
        emitHookLeg(
            h, h.turnTime, input.now, h.catchPoint, mid, input.slot(h.victim), h.victim, 0, false);
        h.turnTime = input.now;
        h.catchPoint = mid;
        h.caught = false;
        h.victim = 0;
      }
      if (h.ended) {
        int endTime = Math.max(h.outEmitted ? h.turnTime : h.startTime, input.now);
        if (!h.outEmitted) {
          int w = h.width > 0 ? Math.round(h.width) : 100;
          emitHookLeg(h, h.startTime, endTime, h.origin, h.maxEnd, -1, 0, w, false);
        } else if (endTime > h.turnTime) {
          Point retTo =
              h.returnAnchor != null
                  ? h.returnAnchor
                  : (h.caught
                      ? h.origin
                      : (position(input.entity(h.caster)) != null
                          ? position(input.entity(h.caster))
                          : h.origin));
          int tSlot = h.caught ? input.slot(h.victim) : -1, tHandle = h.caught ? h.victim : 0;
          emitHookLeg(h, h.turnTime, endTime, h.catchPoint, retTo, tSlot, tHandle, 0, false);
        }
        it.remove();
      } else if (input.now - h.startTime > 6000) {
        it.remove();
      }
    }
  }

  private void reset() {
    hooks.clear();
  }

  private void afterSampling(int tick) throws IOException {
    updateHooks(tick);
  }

  private void openAfterFlights() throws IOException {
    for (Hook h : hooks.values()) {
      if (h.cast == null || h.origin == null || h.maxEnd == null) continue;
      if (!h.outEmitted) {
        int w = h.width > 0 ? Math.round(h.width) : 100;
        emitHookLeg(h, h.startTime, input.now + 1, h.origin, h.maxEnd, -1, 0, w, true);
      } else if (!h.ended) {
        Point retTo =
            h.returnAnchor != null
                ? h.returnAnchor
                : (h.caught
                    ? h.origin
                    : (position(input.entity(h.caster)) != null
                        ? position(input.entity(h.caster))
                        : h.origin));
        int tSlot = h.caught ? input.slot(h.victim) : -1, tHandle = h.caught ? h.victim : 0;
        emitHookLeg(
            h,
            h.turnTime,
            input.now + 1,
            h.catchPoint != null ? h.catchPoint : h.maxEnd,
            retTo,
            tSlot,
            tHandle,
            0,
            true);
      }
    }
  }

  private void move(Modifier m, int tick, int j, Cast c) throws IOException {
    if (c.source() != m.caster() || m.isAura() || !rules.enabled(c.key())) return;
    boolean pull =
        BattleRules.pullMotion(c.key(), m.name())
            && c.target() == m.parent()
            && Math.abs(input.now - c.time()) < 300;
    Point startPos = actors.previous[j];
    if ((pull) && startPos != null) {
      Point origin = startPos, requested = null;
      forceIndex.forced.put(
          m.serial(),
          new Motion(
              c, j, Math.max(input.now, c.time()), origin, input.mask(game.hero(j)), requested));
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
    String chanMod = BattleRules.channelModifier(k);
    if (chanMod != null) {
      for (Modifier m : tablesIn.pendingMods) {
        if (chanMod.equals(m.name())
            && m.caster() == c.source()
            && m.ability() == c.ability()
            && m.duration() > 0) {
          normal = m.duration();
          break;
        }
      }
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
    if (p(button, "m_bAutoCastState") instanceof Boolean on)
      journal.add(
          journal.actions, input.now, journal.key(k), j, source, handle, on ? 1 : 0, -1, tick, 0);
  }

  private boolean ended(int serial, Motion m, int tick) throws IOException {
    boolean ended = tablesIn.endedMods.contains(serial);
    int end = input.now;
    if (!ended && input.now - m.start() < 6000) return false;
    Entity hero = game.hero(m.target());
    Point p = position(hero);
    if (p == null || m.from().distance(p) < 1 || !tablesIn.endedMods.contains(serial)) return true;
    journal.add(
        journal.moves,
        m.start(),
        input.now,
        m.cast().id(),
        m.target(),
        x(m.from()),
        y(m.from()),
        x(p),
        y(p),
        m.visibility() & input.mask(hero));
    return true;
  }

  private final class DragLeg implements BattleLinkIndex.Leg {
    final Cast cast;
    final int target, targetSlot, casterSerial, recipient, started, tick;

    DragLeg(
        Cast cast,
        int target,
        int targetSlot,
        int casterSerial,
        int recipient,
        int started,
        int tick) {
      this.cast = cast;
      this.target = target;
      this.targetSlot = targetSlot;
      this.casterSerial = casterSerial;
      this.recipient = recipient;
      this.started = started;
      this.tick = tick;
    }

    public boolean expire() throws IOException {
      if (tablesIn.endedMods.contains(recipient)
          || tablesIn.deleted.contains(target)
          || tablesIn.deleted.contains(cast.source())) {
        close(input.now, false);
        return true;
      }
      return false;
    }

    public void truncate() throws IOException {
      close(input.now + 1, true);
    }

    @Override
    public void close(int end, boolean clipped) throws IOException {
      if (end > started)
        journal.add(
            beams.connections,
            started,
            end,
            cast.id(),
            target,
            targetSlot,
            casterSerial,
            recipient,
            tick,
            0,
            clipped ? 1 : 0);
    }
  }

  private boolean create(String res, int id, CUserMsg_ParticleManager m) {
    var cr = m.getCreateParticle();
    if (res.equals("pudge_meathook") && rules.enabled("pudge_meat_hook")) {
      int owner = cr.getEntityHandle(), source = cr.getEntityHandleForModifiers();
      hooks.put(id, new Hook(id, good(source) ? source : owner));
      return true;
    }
    return false;
  }

  private boolean existing(int id, CUserMsg_ParticleManager m) {
    Hook hk = hooks.get(id);
    if (hk != null) {
      if (m.hasDestroyParticle()) {
        hk.ended = true;
        return true;
      }
      if (m.hasUpdateParticleEnt()) {
        var cp = m.getUpdateParticleEnt();
        int i = cp.getControlPoint();
        Point fb =
            cp.hasFallbackPosition()
                ? world(cp.getFallbackPosition().getX(), cp.getFallbackPosition().getY())
                : null;
        if (i == 0 && hk.origin == null) {
          if (good(cp.getEntityHandle())) hk.caster = cp.getEntityHandle();
          hk.origin = fb != null ? fb : position(input.entity(hk.caster));
        } else if (i == 1 && !hk.turned) {
          hk.turned = true;
          hk.victim = cp.getEntityHandle();
          hk.catchPoint = fb != null ? fb : position(input.entity(hk.victim));
        } else if (i == 1 && hk.turned && hk.caught && cp.getEntityHandle() == hk.caster) {
          hk.dropped = true;
        }
      } else if (m.hasUpdateParticleTransform() && m.getUpdateParticleTransform().hasPosition()) {
        var cp = m.getUpdateParticleTransform();
        var v = cp.getPosition();
        int i = cp.getControlPoint();
        if (i == 0 && hk.turned) hk.returnAnchor = world(v.getX(), v.getY());
        else if (i == 1 && !hk.turned) hk.maxEnd = world(v.getX(), v.getY());
        else if (i == 2) {
          hk.speed = v.getX();
          hk.maxDist = v.getY();
          hk.width = v.getZ();
        } else if (i == 5 && v.getX() >= 0.5f) hk.caught = true;
      }
      return true;
    }
    return false;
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
}
