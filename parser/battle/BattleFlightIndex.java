package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.BattlePositions.Path;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleFlightIndex.Tracking;
import java.io.IOException;
import java.util.*;

/**
 * Projectile handles and recorded rows in packet order. Motion is implemented by the owner that
 * created the handle.
 */
final class BattleFlightIndex {
  final Map<Integer, Tracking> tracking = new LinkedHashMap<>();
  final Map<Integer, Object[]> linear = new LinkedHashMap<>();

  final Map<Integer, String> linearSources = new HashMap<>();

  abstract static class Tracking {
    final Launch launch;
    final Point origin;
    final int from, actor, target, castId, visibility;
    final Path path;
    int name, last, impact = -1;
    Point pos;
    Object[] emitted;
    private final String owner;
    private final ReplayProfile profile;

    Tracking(
        ReplayProfile profile,
        String owner,
        BattleJournal journal,
        Launch m,
        Point p,
        int j,
        int k,
        int cast,
        int id,
        int vis,
        int at) {
      this.profile = profile;
      this.owner = owner;
      path = new Path(journal);
      launch = m;
      origin = pos = p;
      actor = j;
      target = k;
      castId = cast;
      name = id;
      visibility = vis;
      from = last = at;
    }

    final boolean update() throws IOException {
      try (var scope = profile.owner(owner, "flightUpdate", 1)) {
        return advance();
      }
    }

    final void finish(int end, int reason) throws IOException {
      try (var scope = profile.owner(owner, "flightClose", 1)) {
        publish(end, reason);
      }
    }

    abstract boolean advance() throws IOException;

    abstract void truncate() throws IOException;

    abstract void publish(int end, int reason) throws IOException;

    abstract void nativeArrival(Point destination, int destinationMask) throws IOException;
  }
}
