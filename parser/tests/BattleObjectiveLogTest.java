package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.util.*;

final class BattleObjectiveLogTest {
  static RawEntity tower(int index, float x) {
    return new RawEntity(index, "CDOTA_BaseNPC_Tower")
        .with("m_pEntity.m_nameStringTableIndex", 0)
        .with("CBodyComponent.m_cellX", 80)
        .with("CBodyComponent.m_vecX", x)
        .with("CBodyComponent.m_cellY", 144)
        .with("CBodyComponent.m_vecY", 1)
        .with("m_iHealth", 20)
        .with("m_iTeamNum", 3);
  }

  public static void main(String[] args) throws Exception {
    String name = "npc_dota_badguys_tower1_top";
    var raw = new ReplayPackets();
    raw.table("EntityNames", name);
    var feed = new BattleTestFeed(ReplayProfile.OFF, raw.raw);
    var registry = new BattleRegistry(ReplayProfile.OFF);
    new BattleExport(feed.feed, "dota_v7055", registry);
    var journal = registry.require(BattleJournal.class);
    var table = registry.require(BattleStatusInput.class);
    var objectives = registry.require(BattleObjectiveLog.class);
    var actors = registry.require(BattlePositions.class);
    feed.roster.heroNames[0] = "actor";
    feed.roster.heroNames[3] = "target";
    var entry = new Log(1102, 34, "death", "actor", name, null, 0, 0, 0, true, false, 0, -1, null);
    var a = tower(32, 31.2f);
    var b = tower(33, 37.7f);
    objectives.created("CDOTA_BaseNPC_Tower", a);
    objectives.created("CDOTA_BaseNPC_Tower", b);
    objectives.sample();
    a.with("m_iHealth", 0);
    objectives.global(entry);
    assert Arrays.equals(journal.globals.get(0), a(1102, 2, 0, 10271, 18433, 34, 0));
    b.with("m_iHealth", 0);
    objectives.global(entry);
    assert Arrays.equals(journal.globals.get(1), a(1102, 2, 0, 0, 0, 34, 0));
    assert journal.diagnostics.get("ambiguousObjective") == 1;
    table.deleted.add(a.getHandle());
    objectives.sample();
    objectives.global(entry);
    assert journal.diagnostics.get("ambiguousObjective") == 1;
    assert Arrays.equals(journal.globals.get(2), a(1102, 2, 0, 0, 0, 34, 0));
    actors.life.get(3).addAll(List.of(1099, 1));
    objectives.global(
        new Log(1120, 35, "death", "actor", "target", null, 0, 0, 0, true, true, 0, -1, null));
    assert actors.life.get(3).equals(List.of(1099, 1, 1120, 0));
    assert Arrays.equals(journal.globals.get(3), a(1120, 0, 3, 0, 0, 35));
    System.out.println(
        "OK objective identity, observed health transition, ambiguous locations and life"
            + " timestamps");
  }
}
