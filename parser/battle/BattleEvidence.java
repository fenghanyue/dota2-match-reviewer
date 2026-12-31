package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.util.*;
import skadistats.clarity.model.*;

/**
 * Immutable decoder records and arithmetic. References name the observed actors, not the mechanism
 * owner.
 */
final class BattleEvidence {
  static int handle(Entity e) {
    return e == null ? 0 : e.getHandle();
  }

  static boolean good(int h) {
    return h > 0 && h < 16777215;
  }

  record Point(float x, float y) {
    int ix() {
      return Math.round(x);
    }

    int iy() {
      return Math.round(y);
    }

    float distance(Point p) {
      return (float) Math.hypot(p.x - x, p.y - y);
    }

    boolean near(Point p) {
      return p != null && distance(p) < 1;
    }
  }

  static Point position(float x, float y) {
    return x > 0 && y > 0 && x < 32768 && y < 32768 ? new Point(x, y) : null;
  }

  static Point world(float x, float y) {
    return position(x + 16384, y + 16384);
  }

  static Point position(Entity e) {
    if (e == null) return null;
    Float x = coord(e, "X"), y = coord(e, "Y");
    return x == null || y == null ? null : position(x, y);
  }

  static int x(Point p) {
    return p == null ? 0 : p.ix();
  }

  static int y(Point p) {
    return p == null ? 0 : p.iy();
  }

  static int millis(double seconds) {
    return (int) Math.round(seconds * 1000);
  }

  record Order(
      int tick,
      int source,
      int ability,
      String key,
      int type,
      int target,
      Point point,
      int sequence) {}

  record Log(
      int time,
      int tick,
      String type,
      String actor,
      String target,
      String name,
      int level,
      int mask,
      int flags,
      boolean realActor,
      boolean realTarget,
      int amount,
      int category,
      String owner) {}

  record OpeningCast(double stamp, Log event) {}

  record Cast(
      int id,
      int time,
      int tick,
      String key,
      int slot,
      int source,
      int ability,
      int target,
      int level,
      int mask,
      int flags,
      Point origin,
      int radius,
      Point click,
      String targetName) {
    // Distance from the most recent click is a diagnostic only. Never
    // use this value to move the effect, the caster, or the target.
    int clickError(Point result) {
      return click == null || result == null ? -1 : Math.round(click.distance(result) * 1000);
    }
  }

  // ActiveModifiers uses a recyclable table index. A removed entry can
  // omit the modifier class. Save the serial and parent on creation.
  record Modifier(
      int serial,
      int parent,
      int caster,
      int ability,
      int aura,
      String name,
      int level,
      int duration,
      boolean isAura) {}

  record ButtonFields(FieldPath channel, FieldPath auto, FieldPath alt) {}

  static boolean awake(Entity e) {
    return e != null && integer(n(e, "m_iHealth"), 0) > 0;
  }

  // The last packet replaces the tick estimate with the game-rules
  // clock. It can be earlier than one or more preceding estimates.
  // Remove those samples before recording the authoritative endpoint.
  // Sorting would replay the discarded future after the final observation.
  static boolean trimAfter(List<Integer> track, int stride, int end) {
    int keep = track.size();
    while (keep > 0 && track.get(keep - stride) > end) keep -= stride;
    if (keep == track.size()) return false;
    track.subList(keep, track.size()).clear();
    return true;
  }

  // A TE launch has no guaranteed impact. Integrate its reported speed
  // toward the live target, stop at dodge/deletion, and keep damage separate.
  record Launch(
      int id,
      int source,
      int target,
      int ability,
      int speed,
      String resource,
      Point origin,
      boolean attack,
      boolean dodgeable) {}

  record Linear(
      int id,
      int source,
      Point origin,
      float vx,
      float vy,
      float ax,
      float ay,
      float distance,
      float maxSpeed,
      float fowRadius,
      String resource) {}

  // One displacement per controller serial, regardless of the number of
  // damage ticks. A stun can outlast the motion, or replace it on impact.
  record MotionStamp(String actor, String target, String name, boolean start) {}

  record Displacement(Modifier mod, Cast cast, int target, Point from, int vision, Object[] link) {}

  record Motion(Cast cast, int target, int start, Point from, int visibility, Point requested) {}

  record Teleport(Point destination, int normal, int serial) {}

  // Preserve the observed interval even if the combat log timestamp is
  // one tick ahead of its packet. Pause ticks have already been removed.
  record Packet(int time, int tick, int paused) {}

  record Channel(int start, Cast cast, int normal, Teleport tp, Packet packetStart) {}

  record Birth(int parent, int creator, int serial) {}
}
