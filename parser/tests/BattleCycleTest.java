package io.github.fenghanyue.dotareplay;

import java.util.*;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.CDOTAUserMsg_DestroyLinearProjectile;

final class BattleCycleTest {
  public static void main(String[] args) throws Exception {
    var profile = new ReplayProfile(System::nanoTime);
    var data = new BattleTestFeed(profile);
    var registry = new BattleRegistry(profile);
    var decoder = new BattleExport(data.feed, "dota_v7055", registry);
    data.clock.active = true;
    data.clock.startTick = 41;
    data.clock.startTime = 10;
    var order = new ArrayList<String>();
    var cycle = registry.require(BattleCycle.class);
    var object = registry.require(BattleObjectEvents.class);
    var launches = registry.require(BattleLaunchInput.class);
    var status = registry.require(BattleStatusInput.class);
    var input = registry.require(BattleInput.class);
    cycle.openingSlots.on("fixture", 0, t -> order.add("roster " + t));
    cycle.opening.on(
        "fixture",
        0,
        (t, picked, synthetic) -> order.add("open " + t + " " + picked + " " + synthetic));
    cycle.beforeLogs.on("fixture", 0, t -> order.add("logs"));
    cycle.beforeCopies.on("fixture", 0, t -> order.add("copies"));
    cycle.afterLogs.on("fixture", 0, (t, s) -> order.add("postLog"));
    cycle.beforeActions.on("fixture", 0, t -> order.add("actions"));
    cycle.afterActions.on("fixture", 0, t -> order.add("postActions"));
    cycle.afterChannels.on("fixture", 0, () -> order.add("channels"));
    object.beforeLinks.on("fixture", 0, t -> order.add("links"));
    object.afterLinks.on("fixture", 0, t -> order.add("postLinks"));
    object.beforeModifiers.on("fixture", 0, t -> order.add("modifiers"));
    object.afterModifiers.on("fixture", 0, t -> order.add("postModifiers"));
    object.beforeStates.on("fixture", 0, t -> order.add("states"));
    object.tracked.on("fixture", 0, t -> order.add("tracked"));
    object.beforeUnits.on("fixture", 0, t -> order.add("units"));
    object.pendingParticles.on("fixture", 0, t -> order.add("queued"));
    object.visibility.on("fixture", 0, () -> order.add("visibility"));
    object.beforeSampling.on("fixture", 0, t -> order.add("sample"));
    object.afterSampling.on("fixture", 0, t -> order.add("postSample"));
    object.beforeParticles.on("fixture", 0, t -> order.add("particles"));
    object.afterParticles.on(
        "fixture",
        0,
        t -> {
          if (t == 41) assert launches.stops.equals(Set.of(31));
          order.add("postParticles");
        });
    object.regionsClosed.on(
        "fixture",
        0,
        t -> {
          assert launches.stops.isEmpty();
          order.add("regionsClosed");
        });
    object.afterMotions.on("fixture", 0, t -> order.add("motions"));
    cycle.beforePositions.on("fixture", 0, synthetic -> order.add("positions " + synthetic));
    cycle.positionsRecorded.on(
        "fixture",
        0,
        t -> {
          if (t == 41) assert status.deleted.contains(65);
          order.add("recorded");
        });
    cycle.reset.on("fixture", 0, () -> order.add("reset"));
    decoder.destroy(CDOTAUserMsg_DestroyLinearProjectile.newBuilder().setHandle(31).buildPartial());
    status.deleted.add(65);
    var steps =
        List.of(
            "logs",
            "copies",
            "postLog",
            "actions",
            "postActions",
            "channels",
            "links",
            "postLinks",
            "modifiers",
            "postModifiers",
            "states",
            "tracked",
            "units",
            "queued",
            "visibility",
            "sample",
            "postSample",
            "particles",
            "postParticles",
            "regionsClosed",
            "motions");
    for (int t = 41; t <= 42; t++) {
      boolean synthetic = t == 42;
      data.clock.estimatedClock = synthetic ? .03261 : 0;
      decoder.tick(t, -1, synthetic);
      var expected = new ArrayList<String>();
      if (t == 41) expected.add("roster 41");
      expected.add("open " + t + " -1 " + synthetic);
      expected.addAll(steps);
      expected.add("positions " + synthetic);
      expected.add("recorded");
      assert order.equals(expected) : order;
      assert status.deleted.isEmpty() && status.endedMods.isEmpty();
      assert input.packetTick == t && input.now == (synthetic ? 33 : 0);
      order.clear();
    }
    decoder.reset();
    assert order.equals(List.of("reset"));
    assert registry.require(BattleJournal.class).diagnostics.get("tableReset") == 1;
    assert profile.snapshot(BattleCatalog.owners()).get("installed").equals(Set.of());
    System.out.println(
        "OK opening, packet order, lifetime through launch and position capture, synthetic final"
            + " tick and reset");
  }
}
