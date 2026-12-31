package io.github.fenghanyue.dotareplay;

import java.util.*;
import skadistats.clarity.wire.dota.common.proto.DOTAModifiers.CDOTAModifierBuffTableEntry;

final class BattleModifierPacketsTest {
  private static CDOTAModifierBuffTableEntry entry(int serial, int parent) {
    return CDOTAModifierBuffTableEntry.newBuilder()
        .setParent(parent)
        .setCaster(100)
        .setAbility(400)
        .setSerialNum(serial)
        .setDuration(2.3456f)
        .setAbilityLevel(3)
        .buildPartial();
  }

  public static void main(String[] args) throws Exception {
    var data = new BattleTestFeed();
    var registry = new BattleRegistry(ReplayProfile.OFF);
    var decoder = new BattleExport(data.feed, "dota_v7055", registry);
    var raw = registry.require(BattleStatusInput.class);
    var packets = registry.require(BattleModifierPackets.class);
    var object = registry.require(BattleObjectEvents.class);
    var serials = new ArrayList<Integer>();
    object.endSerial.on("fixture", 0, serials::add);
    decoder.modifier(0, "modifier_fixture", entry(1, 21));
    assert raw.modifiers.isEmpty();
    data.clock.active = true;
    decoder.modifier(0, "modifier_fixture", entry(1, 21));
    decoder.modifier(0, "modifier_fixture", entry(1, 21));
    assert raw.pendingMods.size() == 1 && raw.modifiers.size() == 1;
    var mod = raw.pendingMods.get(0);
    assert mod.duration() == 2346 && mod.level() == 3 && mod.caster() == 100 && mod.parent() == 21;
    decoder.modifier(1, "modifier_other", entry(2, 21));
    decoder.modifier(0, "modifier_fixture", entry(3, 22));
    assert raw.modifiers.get(0).serial() == 3 && raw.modifiers.get(1).serial() == 2;
    assert raw.endedMods.equals(Set.of(1)) && raw.pendingMods.size() == 3;
    packets.clearPacket();
    assert raw.modifiers.size() == 2 && raw.pendingMods.isEmpty() && raw.endedMods.isEmpty();
    packets.opening();
    assert raw.pendingMods.size() == 2;
    packets.clearPacket();
    decoder.modifier(1, null, null);
    decoder.modifier(1, null, null);
    packets.flush(89);
    assert serials.equals(List.of(2)) && raw.modifiers.size() == 1;
    packets.clearPacket();
    decoder.modifier(0, "modifier_fixture", entry(4, 16777215));
    assert raw.modifiers.isEmpty() && raw.pendingMods.isEmpty() && raw.endedMods.equals(Set.of(3));
    packets.flush(90);
    assert serials.equals(List.of(2, 3));
    decoder.modifier(11, "modifier_fixture", entry(5, 20));
    packets.reset();
    assert raw.modifiers.isEmpty() && raw.pendingMods.isEmpty() && raw.endedMods.isEmpty();
    System.out.println(
        "OK raw table slot reuse, changed serial, independent sources on one parent, duplicate"
            + " removals");
  }
}
