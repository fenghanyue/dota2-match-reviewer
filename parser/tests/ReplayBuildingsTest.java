package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.util.*;

final class ReplayBuildingsTest {
  private static RawEntity place(RawEntity e, int team) {
    return e.with("CBodyComponent.m_cellX", 96)
        .with("CBodyComponent.m_vecX", 22.5f)
        .with("CBodyComponent.m_cellY", 88)
        .with("CBodyComponent.m_vecY", 116.25f)
        .with("m_iTeamNum", team);
  }

  public static void main(String[] args) {
    var packet = new ReplayPackets();
    packet.table(
        "EntityNames",
        "npc_dota_goodguys_tower1_top",
        "npc_dota_badguys_tower1_mid",
        "npc_dota_goodguys_fountain");
    var first = place(packet.unit(65, 0), 2).with("m_iHealth", 450).with("m_iMaxHealth", 1200);
    var second = place(packet.unit(67, 1), 3);
    var fountain = place(packet.unit(73, 2), 2);
    var buildings = new ReplayBuildings();
    buildings.created(first, "CDOTA_BaseNPC_Tower");
    buildings.created(second, "CDOTA_BaseNPC_Tower");
    buildings.created(fountain, "CDOTA_Unit_Fountain");
    buildings.created(new RawEntity(74), "CDOTA_Unit_Fountain");
    buildings.created(first, "other");
    String bits = "m_bNPCVisibleState." + SHORT[1];
    packet.raw.radiant = new RawEntity(1).with(bits, 2L);
    packet.raw.dire = new RawEntity(2).with(bits, 0L);
    var vision = new ReplayVision(packet.raw);
    var rows = buildings.sample(packet.raw, vision);
    assert rows.size() == 1
        && Arrays.equals((Object[]) rows.get(0), a(65, 12310.5f, 11380.25f, 2, 450, 1200, 13));
    assert buildings.towerSpec.size() == 2 && buildings.fountainSpec.size() == 1;
    assert ((Object[]) buildings.towerSpec.get(1))[4].equals("npc_dota_badguys_tower1_mid");
    first.with("m_iHealth", 0);
    second.with("m_iHealth", 150);
    rows = buildings.sample(packet.raw, vision);
    assert rows.size() == 2 && ((Object[]) rows.get(0))[4].equals(0);
    assert ((Object[]) rows.get(1))[6].equals(12);
    assert buildings.towerSpec.size() == 2 && buildings.fountainSpec.size() == 1;
    System.out.println(
        "OK building identity, sparse observations, position, visibility and stable order");
  }
}
