package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.util.*;

final class ReplayAbilitiesTest {
  public static void main(String[] args) throws Exception {
    var fixture = new ReplayPackets();
    fixture.table(
        "EntityNames",
        "npc_dota_hero_" + BattleOwnerTest.ROSTER,
        BattleOwnerTest.FOREIGN_A,
        "attribute_bonus",
        "special_bonus_attributes",
        "generic_hidden_primary",
        "ability_dummy",
        "other_button");
    var hero = fixture.unit(12, 0).with("m_iTeamNum", 2);
    fixture.raw.resource =
        new RawEntity(1)
            .with("m_vecPlayerTeamData." + SHORT[0] + ".m_hSelectedHero", hero.getHandle());
    var roster = new ReplayRoster();
    roster.select(0, fixture.raw, ReplayProfile.OFF);
    for (int n = 1; n <= 6; n++) {
      var button =
          fixture
              .unit(20 + n, n)
              .with("m_iLevel", 2)
              .with("m_fCooldown", 12.5f)
              .with("m_bHidden", n == 6);
      hero.with("m_vecAbilities." + SHORT[n - 1], button.getHandle());
    }
    var skills = new ReplayAbilities(roster, fixture.raw, ReplayProfile.OFF);
    var observed = new ArrayList<String>();
    skills.onFirstSource(observed::add);
    for (int tick = 12; tick <= 13; tick++) {
      var row = skills.abilities(hero, 0, tick);
      assert row.size() == 1;
      assert Arrays.equals((Object[]) row.get(0), a(BattleOwnerTest.FOREIGN_A, 2, 12.5f));
    }
    assert observed.equals(List.of(BattleOwnerTest.FOREIGN));
    assert skills.ultChanges.get(0).size() == 1;
    skills.trackUltimate(1, 22, "ready");
    skills.trackUltimate(1, 25, "ready");
    skills.trackUltimate(1, 30, null);
    assert skills.ultChanges.get(1).size() == 2;
    assert Arrays.equals(skills.ultChanges.get(1).get(1), a(30, null));
    System.out.println(
        "OK foreign button, hidden slots, first activation and stable cooldown changes");
  }
}
