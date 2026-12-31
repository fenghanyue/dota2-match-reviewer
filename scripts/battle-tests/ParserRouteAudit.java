package io.github.fenghanyue.dotareplay;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.*;

/** Deployment snapshot, not a required gameplay interface for new sources. */
final class ParserRouteAudit {
  private static final List<Class<?>> PORTS =
      List.of(
          BattleReleases.class,
          BattleRegions.class,
          BattleChannelEvents.class,
          BattleModifierEvents.class,
          BattleHitEvents.class,
          BattleParticleEvents.class,
          BattleLinearEvents.class,
          BattleLaunchEvents.class);

  private static Map<String, Set<String>> inspect(Set<String> expected, String omit)
      throws ReflectiveOperationException {
    var registry =
        new BattleRegistry(
            ReplayProfile.OFF,
            (owner, r) -> {
              if (!owner.equals(omit)) BattleProviders.install(owner, r);
            });
    var export = new BattleExport(new BattleTestFeed().feed, "dota_v7055", registry);
    for (String owner : expected) export.enable(owner);
    var missing = new TreeMap<String, Set<String>>();
    for (Class<?> type : PORTS) {
      for (var field : type.getDeclaredFields()) {
        if (field.getType() != BattleRoute.class) continue;
        // Test-only read of the subscription index, with no invocation of a
        // handler. Some ports keep that index private to the packet adapter.
        field.setAccessible(true);
        var route = (BattleRoute<?>) field.get(registry.require(type));
        if (!route.installed("legacy")) continue;
        var absent = new TreeSet<String>();
        for (String owner : expected) if (!route.installed(owner)) absent.add(owner);
        missing.put(type.getSimpleName() + "." + field.getName(), absent);
      }
    }
    return missing;
  }

  public static void main(String[] args) throws Exception {
    var expected = new TreeSet<String>();
    for (String line : Files.readAllLines(Path.of(args[0]))) {
      var row = line.split("\t", -1);
      if (!row[0].equals("event") && Arrays.asList(row[8].split("[|]")).contains("index.js")) {
        if (!expected.add(row[1])) throw new AssertionError("Duplicate owner " + row[1]);
      }
    }
    assert expected.size() == 380 : "Changed #78 reference " + expected.size();
    var complete = inspect(expected, null);
    assert complete.size() == 15 : complete.keySet();
    for (var route : complete.entrySet()) {
      assert route.getValue().isEmpty() : "Would reach legacy instead of owner " + route;
      System.out.println(route.getKey() + "\t" + expected.size() + "\t" + route.getValue().size());
    }
    // A present catalog key without its installation must be rejected on
    // exactly that source, even though a compatibility listener is present.
    for (String kind : List.of("hero", "item", "unit")) {
      String omitted =
          expected.stream()
              .filter(s -> BattleCatalog.kind(s).equals(kind))
              .findFirst()
              .orElseThrow();
      var reduced = inspect(expected, omitted);
      assert reduced.keySet().equals(complete.keySet());
      for (var entry : reduced.entrySet()) assert entry.getValue().equals(Set.of(omitted)) : entry;
    }
    System.out.println(
        "PASS " + expected.size() * complete.size() + " direct bindings and 3 isolated omissions");
  }
}
