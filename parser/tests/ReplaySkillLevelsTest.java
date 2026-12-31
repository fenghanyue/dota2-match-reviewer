package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.util.*;
import skadistats.clarity.model.FieldPath;
import skadistats.clarity.model.s2.S2LongFieldPath;

final class ReplaySkillLevelsTest {
  public static void main(String[] args) throws Exception {
    var input = new ReplayPackets();
    input.table("EntityNames", "synthetic_spell", "special_bonus_attributes", "special_bonus_test");
    var subject = input.unit(10, 0).with("m_iLevel", 1);
    var attributes = input.unit(11, 1).with("m_iLevel", 2);
    var talent = input.unit(12, 2).with("m_iLevel", 1);
    var hero =
        new RawEntity(4)
            .with("m_vecAbilities." + SHORT[3], subject.getHandle())
            .with("m_vecAbilities." + SHORT[4], attributes.getHandle())
            .with("m_vecAbilities." + SHORT[6], talent.getHandle())
            .with("m_iTotalAbilityPoints", 1)
            .with("m_iAbilityPoints", 0);
    input.entities.put(hero.getHandle(), hero);
    hero.setExistent(true);
    input.raw.resource =
        new RawEntity(1)
            .with("m_vecPlayerTeamData." + SHORT[0] + ".m_hSelectedHero", hero.getHandle());
    var level = new S2LongFieldPath(123);
    for (var entity : List.of(subject, attributes, talent)) entity.field("m_iLevel", level);
    var clock = new ReplayClock();
    var levels = new ReplaySkillLevels(input.raw, clock);
    levels.abilityChanged(subject, new FieldPath[] {new S2LongFieldPath(124), level}, 1);
    levels.trackSkills(10);
    assert levels.skillUpgrades.isEmpty();
    levels.abilityChanged(subject, new FieldPath[] {new S2LongFieldPath(124), level}, 2);
    levels.trackSkills(11);
    assert Arrays.equals(levels.skillUpgrades.get(0), a(11, null, 0, "synthetic_spell", 1));
    clock.startTick = 12;
    clock.estimatedClock = .53264;
    levels.abilityChanged(subject, new FieldPath[] {level}, 1);
    levels.trackSkills(28);
    assert levels.skillUpgrades.size() == 1;
    hero.with("m_iTotalAbilityPoints", 3);
    levels.abilityChanged(attributes, new FieldPath[] {level}, 1);
    levels.abilityChanged(talent, new FieldPath[] {level}, 1);
    levels.trackSkills(29);
    levels.trackSkills(30);
    assert levels.skillUpgrades.size() == 4;
    assert Arrays.equals(levels.skillUpgrades.get(1), a(29, .533, 0, "special_bonus_test", 1));
    for (int i = 1; i <= 2; i++)
      assert Arrays.equals(
          levels.skillUpgrades.get(1 + i), a(29, .533, 0, "special_bonus_attributes", i));
    System.out.println(
        "OK packet field counts, skill point evidence, talent picks, simultaneous ranks and"
            + " pre-horn time");
  }
}
