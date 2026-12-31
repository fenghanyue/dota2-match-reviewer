package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;
import static io.github.fenghanyue.dotareplay.ReplayPackets.modifier;

import java.util.*;
import skadistats.clarity.protobuf.ByteString;

final class ItemAghanimsShardTableTest {
  public static void main(String[] args) throws Exception {
    var input = new ReplayPackets();
    input.table("ModifierNames", "modifier_item_aghanims_shard");
    var roster = new ReplayRoster();
    var hero = input.unit(75, 0);
    roster.heroNames[0] = "fixture";
    roster.heroes[0] = hero;
    var upgrades = new ReplayUpgrades(input.raw, roster, ReplayProfile.OFF);
    int id = hero.getHandle(), reused = id + (1 << 14);
    var active = modifier(id, 0, 1);
    var log = upgrades.aghChanges.get(0);
    ReplayModifiers.read(input.raw, upgrades, null, 11, active);
    ReplayModifiers.read(input.raw, upgrades, null, 12, active);
    upgrades.trackUpgrades(0, 20, hero);
    assert Arrays.equals(log.get(0), a(20, "none", "active"));
    ReplayModifiers.read(input.raw, upgrades, null, 11, ByteString.EMPTY);
    upgrades.trackUpgrades(0, 21, hero);
    assert log.size() == 1;
    ReplayModifiers.read(input.raw, upgrades, null, 12, modifier(reused, 0, 1));
    upgrades.trackUpgrades(0, 22, hero);
    assert log.size() == 2 && Arrays.equals(log.get(1), a(22, "none", "none"));
    assert upgrades.hasUpgrade(reused, false);
    upgrades.clear();
    assert !upgrades.hasUpgrade(reused, false);
    input.active(modifier(reused, 0, 15), modifier(id, 0, 0));
    upgrades.readPermanentBuffs();
    assert ((List<?>) upgrades.permanentBuffs[0]).size() == 1;
    for (int type = 0; type < 1; type++) {
      input.active(modifier(id, type, 11), modifier(reused, type, 99));
      upgrades.readPermanentBuffs();
      var rows = (List<?>) upgrades.permanentBuffs[0];
      assert rows.size() == 1 && Arrays.equals((Object[]) rows.get(0), a("aghanims_shard", 1));
    }
    assert Arrays.equals(upgrades.aghanimUpgrades[0], new String[] {"none", "active"});
    input.active(modifier(reused, 0, 88));
    upgrades.readPermanentBuffs();
    assert upgrades.permanentBuffs[0].equals(List.of());
    System.out.println(
        "OK item_aghanims_shard modifier table, parent serial and permanent benefit");
  }
}
