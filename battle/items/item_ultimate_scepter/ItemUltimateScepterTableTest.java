package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;
import static io.github.fenghanyue.dotareplay.ReplayPackets.modifier;

import java.util.*;
import skadistats.clarity.protobuf.ByteString;

final class ItemUltimateScepterTableTest {
  public static void main(String[] args) throws Exception {
    var input = new ReplayPackets();
    input.table(
        "ModifierNames",
        "modifier_item_ultimate_scepter",
        "modifier_item_ultimate_scepter_consumed",
        "modifier_item_ultimate_scepter_consumed_alchemist");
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
    assert Arrays.equals(log.get(0), a(20, "active", "none"));
    ReplayModifiers.read(input.raw, upgrades, null, 11, ByteString.EMPTY);
    upgrades.trackUpgrades(0, 21, hero);
    assert log.size() == 1;
    ReplayModifiers.read(input.raw, upgrades, null, 12, modifier(reused, 0, 1));
    upgrades.trackUpgrades(0, 22, hero);
    assert log.size() == 2 && Arrays.equals(log.get(1), a(22, "none", "none"));
    assert upgrades.hasUpgrade(reused, true);
    upgrades.clear();
    assert !upgrades.hasUpgrade(reused, true);
    for (int type = 1; type <= 2; type++) {
      ReplayModifiers.read(input.raw, upgrades, null, 12, modifier(id, type, 1));
      assert upgrades.hasUpgrade(id, true);
      ReplayModifiers.read(input.raw, upgrades, null, 12, null);
      assert !upgrades.hasUpgrade(id, true);
    }
    input.active(active);
    upgrades.readPermanentBuffs();
    assert upgrades.permanentBuffs[0].equals(List.of());
    assert Arrays.equals(upgrades.aghanimUpgrades[0], new String[] {"active", "none"});
    input.active(modifier(reused, 0, 88));
    upgrades.readPermanentBuffs();
    assert upgrades.permanentBuffs[0].equals(List.of());
    System.out.println(
        "OK item_ultimate_scepter modifier table, parent serial and permanent benefit");
  }
}
