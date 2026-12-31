package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;

import io.github.fenghanyue.dotareplay.BattleLinkIndex.Connection;
import java.io.IOException;
import java.util.*;

/** Ordered endpoint and position marker evidence by handle and table serial. */
final class BattleLinkIndex {
  final Map<Integer, Connection> connecting = new LinkedHashMap<>();
  final List<Object[]> connections = new ArrayList<>();
  final Set<Launch> movementMarkers = new HashSet<>();

  final Map<Integer, Leg> legs = new LinkedHashMap<>();

  interface Leg {
    boolean expire() throws IOException;

    void close(int end, boolean clipped) throws IOException;

    void truncate() throws IOException;
  }

  abstract static class Connection {
    final Cast cast;
    final int serial;
    int target, recipient, started, tick, targetSlot, marker;

    Connection(Cast c, int serial) {
      cast = c;
      this.serial = serial;
    }

    abstract void close(int end, boolean clipped) throws IOException;

    abstract void truncate() throws IOException;

    abstract boolean retire() throws IOException;

    abstract boolean matches(Launch l);

    abstract void inspect(Modifier m, int tick) throws IOException;

    abstract void launches(int tick) throws IOException;
  }
}
