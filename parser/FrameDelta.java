package io.github.fenghanyue.dotareplay;

import java.util.List;
import java.util.Objects;

/** Lossless transport for long matches. Keep frame zero in the legacy shape
 * for the streaming Android capability reader. Never mutate source rows. */
final class FrameDelta {
    private List<Object> heroes, towers;

    private static boolean equal(Object a,Object b) {
        if (a instanceof List<?> x && b instanceof List<?> y) {
            if (x.size()!=y.size()) return false;
            for (int i=0;i<x.size();i++) if (!Objects.deepEquals(x.get(i),y.get(i))) return false;
            return true;
        }
        return Objects.deepEquals(a,b);
    }

    private static Object[] changes(List<Object> rows, List<Object> previous) {
        Object[] out = rows.toArray();
        if (previous == null || previous.size() != rows.size()) return out;
        for (int i = 0; i < out.length; i++) {
            if (!(out[i] instanceof Object[] row) || !(previous.get(i) instanceof Object[] old)
                    || row.length != old.length || row.length > 30) continue;
            int mask = 0;
            for (int j = 0; j < row.length; j++)
                if (!equal(row[j], old[j])) mask |= 1 << j;
            if (mask == 0) {
                out[i] = 0;
            } else if (Integer.bitCount(mask) + 1 < row.length) {
                Object[] delta = new Object[Integer.bitCount(mask) + 1];
                delta[0] = -mask;  // full hero X and tower index are nonnegative
                for (int j = 0, n = 1; j < row.length; j++)
                    if ((mask & (1 << j)) != 0) delta[n++] = row[j];
                out[i] = delta;
            }
        }
        return out;
    }

    Object[] frame(int tick, double time, List<Object> rows, List<Object> sites) {
        Object[] players = changes(rows, heroes);
        Object[] buildings = changes(sites, towers);
        heroes = rows;
        towers = sites;
        return new Object[]{tick, time, players, buildings};
    }
}
