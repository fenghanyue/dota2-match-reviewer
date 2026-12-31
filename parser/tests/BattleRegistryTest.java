package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleOwnerTest.*;

import java.util.*;

final class BattleRegistryTest {
  public static void main(String[] args) {
    long[] time = {0};
    var profile = new ReplayProfile(() -> ++time[0]);
    var events = new BattleSignal<Runnable>(profile, "packet");
    var sequence = new ArrayList<String>();
    var installed = new ArrayList<String>();
    var registry =
        new BattleRegistry(
            profile,
            (name, ports) -> {
              installed.add(name);
              ports.require(BattleSignal.class); // installation can resolve typed dependencies
              events.on(name, name.equals(ROSTER) ? 2 : 1, () -> sequence.add(name));
              ports.enable(name); // a repeated observation cannot multiply subscribers
            });
    registry.offer(events);
    assert registry.require(BattleSignal.class) == events;
    registry.enable(null);
    registry.enable("missing");
    assert installed.isEmpty();
    registry.enable(ROSTER);
    var first = events.listeners();
    registry.enable(ROSTER);
    registry.observe(FOREIGN_A);
    registry.observe(FOREIGN_B);
    registry.observe(ITEM_KEY);
    assert installed.equals(List.of(ROSTER, FOREIGN, ITEM)) : installed;
    assert registry.active(FOREIGN) && !registry.active(COPY);
    assert first.size() == 1;
    for (var hook : events.listeners())
      try (var scope = hook.enter()) {
        hook.handle.run();
      }
    var tied = new ArrayList<>(List.of(FOREIGN, ITEM));
    Collections.sort(tied);
    tied.add(ROSTER);
    assert sequence.equals(tied) : sequence;
    try {
      events.on(ROSTER, 2, () -> {});
      throw new AssertionError("duplicate");
    } catch (IllegalStateException expected) {
    }
    try {
      registry.offer(events);
      throw new AssertionError("duplicated input");
    } catch (IllegalStateException expected) {
    }
    try {
      registry.require(String.class);
      throw new AssertionError("missing input");
    } catch (IllegalStateException expected) {
    }
    var routes = new BattleRoute<Runnable>(registry, "direct");
    routes.on(FOREIGN, () -> sequence.add("direct"));
    var direct = routes.key(FOREIGN_A);
    assert direct.owner.equals(FOREIGN);
    try (var scope = direct.enter()) {
      direct.handle.run();
    }
    assert routes.key("missing") == null && routes.owner(ROSTER) == null;
    assert sequence.size() == 4 && sequence.get(3).equals("direct");
    try {
      routes.on(FOREIGN, () -> {});
      throw new AssertionError("duplicate route");
    } catch (IllegalStateException expected) {
    }
    assert profile.snapshot(BattleCatalog.owners()).get("active").equals(new TreeSet<>(installed));
    var copy = events.listeners();
    var temporary = events.subscribe(COPY, 4, () -> sequence.add("copy"));
    assert copy.size() == 3;
    var inFlight = events.listeners();
    temporary.cancel();
    assert inFlight.size() == 4 && events.listeners().size() == 3;
    events.on(COPY, 4, () -> sequence.add("again"));
    temporary.cancel();
    assert events.listeners().size() == 4;
    var nextMatch = new BattleRegistry(ReplayProfile.OFF);
    assert !nextMatch.active(FOREIGN);
    System.out.println(
        "OK registry: lazy installation, foreign key, ordering, isolation and rejection");
  }
}
