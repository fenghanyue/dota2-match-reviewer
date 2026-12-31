package io.github.fenghanyue.dotareplay;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.function.LongSupplier;

/**
 * One synchronous export, one call stack. There is no process-wide sample store. A disabled scope
 * is null, so try-with-resources skips close() and needs neither a timer read nor a temporary
 * object.
 */
final class ReplayProfile {
  static final ReplayProfile OFF = new ReplayProfile(null);
  private final LongSupplier clock;
  private final Map<String, Counter> counters;
  private final Set<String> observed;
  private final Map<String, Owner> sources;
  private Scope current;

  static ReplayProfile configured(String path) {
    return path == null || path.isEmpty() ? OFF : new ReplayProfile(System::nanoTime);
  }

  ReplayProfile(LongSupplier clock) {
    this.clock = clock;
    counters = clock == null ? null : new LinkedHashMap<>();
    observed = clock == null ? null : new TreeSet<>();
    sources = clock == null ? null : new TreeMap<>();
  }

  boolean enabled() {
    return clock != null;
  }

  void activate(String id) {
    if (enabled() && id != null && BattleCatalog.contains(id)) observed.add(id);
  }

  private static final class Counter {
    long calls, events, total, self;

    Map<String, Object> row(String name, long duration) {
      Map<String, Object> row = new LinkedHashMap<>();
      row.put("name", name);
      row.put("calls", calls);
      row.put("events", events);
      row.put("totalMs", total / 1e6);
      row.put("selfMs", self / 1e6);
      row.put("share", duration == 0 ? 0 : (double) self / duration);
      return row;
    }
  }

  // An owner can call another one and re-enter itself through a typed event.
  // Count that outer interval once. Every stage retains its own call count.
  private static final class Owner {
    final Counter time = new Counter();
    final Map<String, Counter> stages = new HashMap<>();
    int depth;
    boolean installed, executed;
  }

  final class Scope implements AutoCloseable {
    private final Scope parent;
    private final Counter counter;
    private final Owner origin;
    private final long start;
    private long children;

    private Scope(Counter counter, int events, Owner origin) {
      this.origin = origin;
      if (origin != null) {
        origin.depth++;
        origin.time.calls++;
        origin.time.events += events;
      }
      this.parent = current;
      this.counter = counter;
      counter.calls++;
      counter.events += events;
      this.start = clock.getAsLong();
    }

    @Override
    public void close() {
      if (current != this) throw new IllegalStateException("Unbalanced replay profile scope");
      long elapsed = clock.getAsLong() - start;
      counter.total += elapsed;
      counter.self += elapsed - children;
      if (origin != null) {
        if (--origin.depth == 0) origin.time.total += elapsed;
        origin.time.self += elapsed - children;
      }
      current = parent;
      if (parent != null) parent.children += elapsed;
    }
  }

  Scope enter(String module, int events) {
    if (!enabled()) return null;
    Counter counter = counters.computeIfAbsent(module, name -> new Counter());
    return current = new Scope(counter, events, null);
  }

  Scope owner(String id, String stage, int events) {
    if (!enabled() || id == null) return null;
    Owner group = sources.computeIfAbsent(id, key -> new Owner());
    if (stage.equals("install")) group.installed = true;
    else group.executed = true;
    Counter counter = group.stages.get(stage);
    if (counter == null) {
      counter = new Counter();
      group.stages.put(stage, counter);
      counters.put(BattleCatalog.kind(id) + "." + id + "." + stage, counter);
    }
    return current = new Scope(counter, events, group);
  }

  private static Long peakKiB() {
    // Process RSS high water mark, including non-heap buffers. This
    // measurement is available on Linux and on Android via /proc/self.
    try (var file = new BufferedReader(new FileReader("/proc/self/status"))) {
      for (String line; (line = file.readLine()) != null; ) {
        if (line.startsWith("VmHWM:"))
          return Long.parseLong(line.substring(6).trim().split("\\s+")[0]);
      }
    } catch (IOException | NumberFormatException | SecurityException ignored) {
    }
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
      modules.add(entry.getValue().row(entry.getKey(), sum));
    }
    data.put("modules", modules);

    Set<String> active = new TreeSet<>(), installed = new TreeSet<>(), executed = new TreeSet<>();
    List<Map<String, Object>> owners = new ArrayList<>();
    for (var entry : sources.entrySet()) {
      String id = entry.getKey();
      Owner owner = entry.getValue();
      owners.add(owner.time.row(BattleCatalog.kind(id) + "." + id, sum));
      // Unidentified historical events have timings but are outside the catalog.
      if (!registered.contains(id)) continue;
      active.add(id);
      if (owner.installed) installed.add(id);
      if (owner.executed) executed.add(id);
    }
    data.put("owners", owners);
    Set<String> seen = new TreeSet<>(observed);
    seen.addAll(active);
    data.put("observed", seen);
    data.put("installed", installed);
    data.put("executed", executed);
    data.put("active", active);
    Set<String> inactive = new TreeSet<>(registered);
    inactive.removeAll(active);
    data.put("inactive", inactive);
    return data;
  }

  void write(String path) throws IOException {
    if (!enabled()) return;
    Map<String, Object> data = snapshot(BattleCatalog.owners());
    try (var out =
        new BufferedWriter(
            new OutputStreamWriter(new FileOutputStream(path), StandardCharsets.UTF_8))) {
      ReplayOutput.json(data, out);
      out.write('\n');
    }
  }
}
