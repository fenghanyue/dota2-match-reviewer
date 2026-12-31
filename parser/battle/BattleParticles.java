package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.util.*;

/** Particle handles, raw control points, attachments and observations waiting for dispatch. */
final class BattleParticles {
  static final class Particle {
    String provider;
    final String name;
    final int caster, owner;
    Point origin, end, axis;
    float rx, ry, rz, width, waveDuration, startZ, endZ, ux, uy, speed, fowRadius;
    int binding, victim, chain, age, created;
    // One private extension is owned by the resource subscriber. No registry of live
    // particle handles is needed and it dies with this instance even after a table reset.
    private Object attachment;

    <T> T local(Class<T> type, java.util.function.Supplier<T> create) {
      if (attachment == null) attachment = create.get();
      return type.cast(attachment);
    }

    boolean dirty = true, used;
    Shot shot;

    Particle(String name, int caster, int owner) {
      this.name = name;
      this.caster = caster;
      this.owner = owner;
    }
  }

  final Map<Integer, Particle> particles = new LinkedHashMap<>();
  final Set<Integer> endedParticles = new HashSet<>();

  static final class Shot {
    final Cast cast;
    final int from;
    final Point origin, aim;
    final float speed;
    final int radius;

    Shot(Cast cast, int from, Point origin, Point aim, float speed, int radius) {
      this.cast = cast;
      this.from = from;
      this.origin = origin;
      this.aim = aim;
      this.speed = speed;
      this.radius = radius;
    }
  }
}
