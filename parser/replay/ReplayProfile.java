package io.github.fenghanyue.dotareplay;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.function.LongSupplier;

/**
 * One synchronous export, one call stack. There is no process-wide sample
 * store. A disabled scope is null, so try-with-resources skips close() and
 * needs neither a timer read nor a temporary object.
 */
final class ReplayProfile {
    static final ReplayProfile OFF = new ReplayProfile(null);
    private final LongSupplier clock;
    private final Map<String, Counter> counters;
    private final Set<String> active;
    private Scope current;

    static ReplayProfile configured(String path) {
        return path == null || path.isEmpty() ? OFF : new ReplayProfile(System::nanoTime);
    }

    ReplayProfile(LongSupplier clock) {
        this.clock = clock;
        counters = clock == null ? null : new LinkedHashMap<>();
        active = clock == null ? null : new TreeSet<>();
    }

    boolean enabled() { return clock != null; }

    void activate(String id) {
        if (enabled() && id != null) active.add(id);
    }

    private static final class Counter {
        long calls, events, total, self;
    }

    final class Scope implements AutoCloseable {
        private final Scope parent;
        private final Counter counter;
        private final long start;
        private long children;

        private Scope(Counter counter, int events) {
            this.parent = current;
            this.counter = counter;
            counter.calls++;
            counter.events += events;
            this.start = clock.getAsLong();
        }

        @Override public void close() {
            if (current != this) throw new IllegalStateException("Unbalanced replay profile scope");
            long elapsed = clock.getAsLong() - start;
            counter.total += elapsed;
            counter.self += elapsed - children;
            current = parent;
            if (parent != null) parent.children += elapsed;
        }
    }

    Scope enter(String module, int events) {
        if (!enabled()) return null;
        Counter counter = counters.computeIfAbsent(module, name -> new Counter());
        return current = new Scope(counter, events);
    }

    Scope owner(String id, String stage, int events) {
        if (!enabled() || id == null) return null;
        active.add(id);
        return enter(BattleCatalog.kind(id) + "." + id + "." + stage, events);
    }

    private static Long peakKiB() {
        // Process RSS high water mark, including non-heap buffers. This
        // measurement is available on Linux and on Android via /proc/self.
        try (var file = new BufferedReader(new FileReader("/proc/self/status"))) {
            for (String line; (line = file.readLine()) != null;) {
                if (line.startsWith("VmHWM:"))
                    return Long.parseLong(line.substring(6).trim().split("\\s+")[0]);
            }
        } catch (IOException | NumberFormatException | SecurityException ignored) {}
        return null;
    }

    Map<String, Object> snapshot(Collection<String> registered) {
        if (current != null) throw new IllegalStateException("Replay profile still running");
        if (!enabled()) return Map.of();
        Map<String, Object> data = new LinkedHashMap<>();
        long sum = 0;
        for (Counter c : counters.values()) sum += c.self;
        data.put("elapsedMs", sum / 1e6);
        data.put("peakKiB", peakKiB());
        List<Map<String, Object>> modules = new ArrayList<>();
        for (var entry : counters.entrySet()) {
            Map<String, Object> row = new LinkedHashMap<>();
            Counter c = entry.getValue();
            row.put("name", entry.getKey());
            row.put("calls", c.calls);
            row.put("events", c.events);
            row.put("totalMs", c.total / 1e6);
            row.put("selfMs", c.self / 1e6);
            row.put("share", sum == 0 ? 0 : (double)c.self / sum);
            modules.add(row);
        }
        data.put("modules", modules);
        data.put("active", new TreeSet<>(active));
        Set<String> inactive = new TreeSet<>(registered);
        inactive.removeAll(active);
        data.put("inactive", inactive);
        return data;
    }

    void write(String path) throws IOException {
        if (!enabled()) return;
        Map<String, Object> data = snapshot(BattleCatalog.owners());
        try (var out = new BufferedWriter(new OutputStreamWriter(new FileOutputStream(path), StandardCharsets.UTF_8))) {
            ReplayExport.json(data, out);
            out.write('\n');
        }
    }
}
