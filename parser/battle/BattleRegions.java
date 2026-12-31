package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.io.IOException;
import java.util.*;

/** Raw region buffers in replay order. Begin dispatch uses the skill, not the selected hero. */
final class BattleRegions {
  final Map<Integer, Area> active = new LinkedHashMap<>();
  final Map<Integer, Area> particleAreas = new HashMap<>();
  final Map<Integer, Area> cloneBuffs = new LinkedHashMap<>();
  final Map<Integer, Area> beamAreas = new LinkedHashMap<>();

  enum Phase {
    CLONE,
    BEAM,
    ACTIVE
  }

  interface Factory {
    Area begin(Cast cast, int parent, int serial, int start, int duration, Point center, int flags);
  }

  private final BattleRoute<Factory> sources;

  BattleRegions(BattleRegistry registry) {
    sources = new BattleRoute<>(registry, "region");
  }

  void register(String owner, Factory factory) {
    sources.on(owner, factory);
  }

  Area begin(Cast cast, int parent, int serial, int start, int duration, Point center, int flags) {
    var origin = sources.key(cast.key());
    if (origin == null) origin = sources.owner("legacy");
    try (var timing = origin.enter()) {
      return origin.handle.begin(cast, parent, serial, start, duration, center, flags);
    }
  }

  /** Unencoded region fields. Origin-specific subclasses own sampling and expiry. */
  abstract static class Area {
    final Cast cast;
    final int parent, serial, from, packetStart;
    int evidence, normal, radius, activated, observed, firstMask, radiusAt;
    // Thousandths of a game unit, -1 if there was no independent
    // control point. Compare CP0 to a thinker or an earlier launch CP1.
    int residual = -1, expected, bindingName = -1;
    float measured;
    int peer;
    Point axisEnd;
    Point center;
    final List<Integer> changes = new ArrayList<>(), waves = new ArrayList<>();
    List<Integer> health;
    int lastMask = -1, lastX, lastY;

    final String owner;
    private final ReplayProfile profile;

    Area(
        ReplayProfile profile,
        String owner,
        int now,
        Cast cast,
        int parent,
        int serial,
        int start,
        int duration,
        Point center,
        int flags) {
      this.owner = owner;
      this.profile = profile;
      this.cast = cast;
      this.parent = parent;
      this.serial = serial;
      this.from = start;
      this.packetStart = now;
      this.center = center;
      normal = duration;
      evidence = flags;
      activated = start;
      observed = start;
      radiusAt = start;
    }

    final void sample() throws IOException {
      try (var scope = profile.owner(owner, "sample", 1)) {
        onSample();
      }
    }

    final void finish(int end) throws IOException {
      finish(end, cast.id());
    }

    final void finish(int end, int reference) throws IOException {
      try (var scope = profile.owner(owner, "close", 1)) {
        onEnd(end, reference);
      }
    }

    abstract void onSample() throws IOException;

    abstract void onEnd(int end, int castId) throws IOException;

    final boolean expire(Phase phase, int tick) throws IOException {
      try (var scope = profile.owner(owner, "regionEndCheck", 1)) {
        return onPacketEnd(phase, tick);
      }
    }

    abstract boolean onPacketEnd(Phase phase, int tick) throws IOException;

    abstract void truncate() throws IOException;

    abstract void particleEnd() throws IOException;

    abstract void truncateParticle() throws IOException;

    // Lossless compression of repeated masks and coordinates.
    final void append(BattleJournal journal, BattleFeed game, int now, Point p, int vis)
        throws IOException {
      if (center == null) {
        center = p;
        observed = now;
      }
      if (lastMask < 0) firstMask = vis;
      boolean corrected = !game.active() && trimAfter(changes, 4, now);
      if (lastMask >= 0 && (corrected || lastMask != vis || lastX != p.ix() || lastY != p.iy())) {
        journal.point();
        changes.add(now);
        changes.add(p.ix());
        changes.add(p.iy());
        changes.add(vis);
      }
      lastMask = vis;
      lastX = p.ix();
      lastY = p.iy();
    }

    final void write(
        BattleJournal journal, int end, int castId, int shape, int packetEnd, int error)
        throws IOException {
      Object[] row =
          a(
              from,
              end,
              castId,
              parent,
              center.x(),
              center.y(),
              radius,
              normal,
              firstMask,
              evidence,
              activated,
              changes,
              waves,
              shape,
              observed,
              serial,
              x(axisEnd),
              y(axisEnd),
              radiusAt,
              residual,
              measured,
              expected,
              packetStart,
              packetEnd,
              error);
      if (bindingName >= 0) {
        row = Arrays.copyOf(row, 26);
        row[25] = bindingName;
      }
      journal.add(journal.regions, row);
    }
  }
}
