package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;

import java.util.*;
import skadistats.clarity.model.FieldPath;
import skadistats.clarity.model.s2.S2LongFieldPath;

final class BattleOrderPacketsTest {
  public static void main(String[] args) throws Exception {
    var data = new BattleTestFeed();
    var registry = new BattleRegistry(ReplayProfile.OFF);
    var decoder = new BattleExport(data.feed, "dota_v7055", registry);
    var packets = registry.require(BattleOrderPackets.class);
    var commands = registry.require(BattleCommands.class);
    var table = registry.require(BattleStatusInput.class);
    var button = new RawEntity(15);
    var channel = new S2LongFieldPath(120);
    var auto = new S2LongFieldPath(123);
    button.field("m_flChannelStartTime", channel);
    button.field("m_bAutoCastState", auto);
    var changes = new FieldPath[] {new S2LongFieldPath(121), channel, auto};
    decoder.changed(button, changes, 3);
    assert commands.autoChanges.isEmpty() && table.channelChanges.isEmpty();
    data.clock.active = true;
    decoder.changed(button, changes, 2);
    decoder.changed(button, changes, 2);
    assert table.channelChanges.equals(Map.of(button.getHandle(), button));
    assert commands.autoChanges.isEmpty();
    decoder.changed(button, changes, 3);
    decoder.changed(button, changes, 3);
    assert commands.autoChanges.equals(Set.of(button.getHandle()));
    commands.autoOrders.put(button.getHandle(), 0);
    packets.actions(302);
    assert commands.autoChanges.isEmpty() && commands.autoOrders.isEmpty();
    var first = new Order(100, 201, 301, "fixture", 6, 0, null, 41);
    var second = new Order(101, 202, 302, "fixture", 6, 0, null, 42);
    commands.orders.add(first);
    commands.orders.add(second);
    commands.pendingAim[3] = second;
    packets.trim(300);
    assert new ArrayList<>(commands.orders).equals(List.of(first, second));
    packets.trim(301);
    assert new ArrayList<>(commands.orders).equals(List.of(second));
    packets.reset();
    assert commands.orders.isEmpty() && commands.pendingAim[3] == null;
    System.out.println(
        "OK counted changes, per-handle order, pregame filter, time window and command reset");
  }
}
