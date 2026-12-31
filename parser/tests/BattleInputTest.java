package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.util.*;

final class BattleInputTest {
  public static void main(String[] args) {
    var p = new ReplayPackets();
    p.table(
        "EntityNames",
        "npc_dota_hero_fixture",
        "item_fixture",
        "ability_foreign",
        "npc_dota_unit_fixture");
    p.table("UnitNames", "npc_dota_fixture_specific");
    var data = new BattleTestFeed(ReplayProfile.OFF, p.raw);
    var input = new BattleInput(data.feed, () -> p.lookup, () -> null, () -> p.strings);
    var original = p.unit(1, 0).with("m_iPlayerID", 8).with("m_iTeamNum", 2);
    var opponent = p.unit(2, 0).with("m_iPlayerID", 8).with("m_iTeamNum", 3);
    var subject =
        p.unit(3, 3)
            .with("m_iPlayerID", 8)
            .with("m_iTeamNum", 2)
            .with("m_hOwnerEntity", opponent.getHandle())
            .with("m_iUnitNameStringTableIndex", 0);
    var skill = p.unit(4, 2);
    var item = p.unit(5, 1);
    data.roster.heroNames[0] = "fixture";
    data.roster.heroNames[9] = "fixture";
    data.roster.heroes[0] = original;
    data.roster.heroes[9] = opponent;
    input.advance(1002, 84);
    original.with("m_vecAbilities." + SHORT[31], skill.getHandle());
    opponent.with("m_hItems." + SHORT[17], item.getHandle());
    assert input.slot("fixture") == -1
        && input.slot(original.getHandle()) == 0
        && input.slot(opponent.getHandle()) == 9;
    assert input.ownerSlot(subject) == 9 && input.slot(subject.getHandle()) == -1;
    assert input.definition(subject).equals("npc_dota_fixture_specific");
    subject.with("m_hOwnerEntity", opponent.getHandle() + (1 << 14));
    assert input.ownerSlot(subject) == 0;
    opponent.with("m_iTeamNum", 2);
    assert input.ownerSlot(subject) == -1;
    assert input.findButton(original, "ability_foreign") == skill;
    assert input.findButton(opponent, "item_fixture") == item;
    assert input.index(0) == null && input.index(16384) == null && input.index(4) == skill;
    skill.setExistent(false);
    assert input.entity(skill.getHandle()) == null
        && input.findButton(original, "ability_foreign") == null;
    assert input.entity(0) == null && input.entity(16777215) == null;
    data.roster.heroes[0] = null;
    input.advance(1222, 85);
    assert input.slot(original.getHandle()) == -1 && input.packetTick == 85 && input.now == 1222;
    data.clock.previousTick = 84;
    p.raw.rules = new RawEntity(7).with("m_pGameRules.m_nTotalPausedTicks", 102);
    assert input.packet().equals(new Packet(1222, 84, 102));
    data.clock.startTime = 250;
    assert input.logTime(ReplayPackets.log("DAMAGE", 250.125f, Map.of())) == 125;
    assert world(0, 0).equals(new Point(16384, 16384));
    assert position(0, 16) == null
        && position(32768, 16) == null
        && position(Float.NaN, 16) == null;
    assert position(1.5f, 3.25f).ix() == 2 && position(1.5f, 3.25f).iy() == 3;
    System.out.println(
        "OK direct owner, actor, duplicate names, stale serial, source tables, clock and"
            + " coordinates");
  }
}
