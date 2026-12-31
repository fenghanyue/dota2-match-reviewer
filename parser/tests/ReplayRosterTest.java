package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.util.*;

final class ReplayRosterTest {
  public static void main(String[] args) {
    var input = new ReplayPackets();
    input.table("EntityNames", "npc_dota_hero_alpha", "npc_dota_hero_bravo");
    var first = input.unit(12, 0).with("m_iTeamNum", 2);
    var second = input.unit(13, 1).with("m_iTeamNum", 4);
    String property = "m_vecPlayerTeamData." + SHORT[3] + ".m_hSelectedHero";
    var resource = new RawEntity(45).with(property, first.getHandle());
    input.raw.resource = resource;
    var roster = new ReplayRoster();
    List<String> selected = new ArrayList<>();
    roster.onSelected(selected::add);
    assert roster.select(3, input.raw, ReplayProfile.OFF) == first;
    assert roster.team(3, first) == 2;
    assert roster.team(3, second) == 0 && roster.teams[3].equals(2);
    // Copying a model or changing the selected entity doesn't transfer a player identity.
    resource.with(property, second.getHandle());
    assert roster.select(3, input.raw, ReplayProfile.OFF) == second;
    assert selected.equals(List.of("alpha")) && roster.uniqueSlot("alpha") == 3;
    roster.heroNames[4] = "alpha";
    assert roster.uniqueSlot("alpha") == null;
    second.setExistent(false);
    assert roster.select(3, input.raw, ReplayProfile.OFF) == null;
    first.setExistent(true);
    resource.with(property, first.getHandle() + 16384);
    assert roster.select(3, input.raw, ReplayProfile.OFF) == null;
    resource.with(property, 16777215);
    assert roster.select(3, input.raw, ReplayProfile.OFF) == null;
    assert input.raw.td(1) == null;
    System.out.println(
        "OK roster handles, stale serials, teams, duplicate names and selection lifetime");
  }
}
