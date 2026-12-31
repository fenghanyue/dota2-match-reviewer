package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;

import skadistats.clarity.wire.dota.common.proto.DOTAModifiers.CDOTAModifierBuffTableEntry;

/** Keen Teleport keeps its own destination even when two channels use the same status name. */
final class HeroTinkerChannelTest {
  private static CDOTAModifierBuffTableEntry point(int ability, int serial, int x, int y) {
    var builder = CDOTAModifierBuffTableEntry.newBuilder()
        .setAbility(ability).setParent(500).setCaster(500).setSerialNum(serial).setDuration(3);
    builder.getVEndBuilder().setX(x).setY(y);
    return builder.buildPartial();
  }

  public static void main(String[] args) throws Exception {
    var data = new BattleTestFeed();
    var registry = new BattleRegistry(ReplayProfile.OFF);
    var decoder = new BattleExport(data.feed, "dota_v7055", registry);
    var input = registry.require(BattleInput.class);
    var channels = registry.require(BattleChannelEvents.class);
    var open = registry.require(BattleChannelIndex.class).openChannels;
    var journal = registry.require(BattleJournal.class);
    var index = registry.require(BattleCastIndex.class);
    var raw = registry.require(BattleStatusInput.class);
    var packets = registry.require(BattleModifierPackets.class);
    data.clock.active = true;
    input.now = 403133;
    String skill = "tinker_keen_teleport";
    int id = 12108079;
    String status = "modifier_teleporting";
    decoder.modifier(8, status, point(id, 1251, 416, 165));
    decoder.modifier(9, status, point(id + 16384, 1252, 100, 100));
    decoder.modifier(10, "modifier_other", point(id, 1253, 200, 200));
    index.byAbility.put(id, new Cast(294, input.now, 12094, skill, 6, 500, id, 0, 1, 0, 0,
        position(23073, 22289), 0, null, null));
    String owner = channels.owner(skill);
    assert "tinker".equals(owner);
    channels.channelStart(owner, null, id, 12094, skill);
    var ch = open.get(id);
    assert ch != null && ch.tp() != null : "missing destination for the matching ability handle";
    assert ch.tp().serial() == 1251 && ch.tp().destination().equals(position(16800, 16549));
    assert ch.normal() == 0;
    packets.clearPacket();
    assert raw.endpoint(status, id) == null;
    raw.endedMods.add(1252);
    channels.ongoing(skill, id, ch);
    assert open.get(id) == ch;
    input.now += 3000;
    raw.endedMods.add(1251);
    channels.ongoing(skill, id, ch);
    assert open.isEmpty() && journal.channels.size() == 1;
    var row = journal.channels.get(0);
    assert row[0].equals(403133) && row[1].equals(406133) && row[2].equals(294);
    assert row[5].equals(16800) && row[6].equals(16549);
    assert journal.moves.isEmpty(); // no evidence of arrival at the destination
    index.byAbility.put(id, new Cast(295, input.now, 12184, skill, 6, 500, id, 0, 1, 0, 0,
        null, 0, null, null));
    channels.channelStart(owner, null, id, 12184, skill);
    assert open.get(id).tp() == null;
    decoder.modifier(9, status, point(id, 1254, 100, 100));
    assert raw.endpoint(status, id).getSerialNum() == 1254;
    packets.reset();
    assert raw.endpoint(status, id) == null;
  }
}
