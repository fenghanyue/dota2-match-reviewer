package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;
import static io.github.fenghanyue.dotareplay.ReplayPackets.modifier;

import java.util.*;

final class HeroLegionCommanderTableTest {
  public static void main(String[] args) throws Exception {
    var input = new ReplayPackets();
    input.table("ModifierNames", "modifier_legion_commander_duel_damage_boost");
    var roster = new ReplayRoster();
    var hero = input.unit(75, 0);
    roster.heroNames[0] = "legion_commander";
    roster.heroes[0] = hero;
    var upgrades = new ReplayUpgrades(input.raw, roster, ReplayProfile.OFF);
    int id = hero.getHandle(), reused = id + (1 << 14);
    input.active(modifier(reused, 0, 15), modifier(id, 0, 0));
    upgrades.readPermanentBuffs();
    assert upgrades.permanentBuffs[0].equals(List.of());
    for (int type = 0; type < 1; type++) {
      input.active(modifier(id, type, 11), modifier(reused, type, 99));
      upgrades.readPermanentBuffs();
      var rows = (List<?>) upgrades.permanentBuffs[0];
      assert rows.size() == 1 && Arrays.equals((Object[]) rows.get(0), a("duel_damage", 11));
    }
    input.active(modifier(reused, 0, 88));
    upgrades.readPermanentBuffs();
    assert upgrades.permanentBuffs[0].equals(List.of());
    System.out.println("OK legion_commander modifier table, parent serial and permanent benefit");
  }
}
