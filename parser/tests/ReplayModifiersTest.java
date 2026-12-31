package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;
import static io.github.fenghanyue.dotareplay.ReplayPackets.modifier;

import java.util.*;
import skadistats.clarity.protobuf.ByteString;

final class ReplayModifiersTest {
  public static void main(String[] args) throws Exception {
    var input = new ReplayPackets();
    var hero = input.unit(1, 0);
    var roster = new ReplayRoster();
    roster.heroNames[0] = "fixture";
    roster.heroes[0] = hero;
    var upgrades = new ReplayUpgrades(input.raw, roster, ReplayProfile.OFF);
    var log = upgrades.aghChanges.get(0);
    var sample = modifier(hero.getHandle(), 0, 8);
    var broken = ByteString.copyFrom(new byte[] {0x0a, (byte) 0xff});
    ReplayModifiers.read(input.raw, upgrades, null, 4, sample);
    upgrades.trackUpgrades(0, 1, hero);
    assert Arrays.equals(log.get(0), a(1, null, null));
    input.table("ModifierNames", "modifier_fixture");
    ReplayModifiers.read(input.raw, upgrades, null, 4, modifier(hero.getHandle(), 1, 0));
    upgrades.trackUpgrades(0, 2, hero);
    assert log.size() == 1;
    ReplayModifiers.read(input.raw, upgrades, null, 4, sample);
    upgrades.trackUpgrades(0, 3, hero);
    assert log.size() == 2 && Arrays.equals(log.get(1), a(3, "none", "none"));
    ReplayModifiers.read(input.raw, upgrades, null, 4, broken);
    ReplayModifiers.read(input.raw, upgrades, null, 5, broken);
    upgrades.trackUpgrades(0, 4, hero);
    ReplayModifiers.read(input.raw, upgrades, null, 4, null);
    upgrades.trackUpgrades(0, 5, hero);
    assert log.size() == 3 && Arrays.equals(log.get(2), a(4, null, null));
    ReplayModifiers.read(input.raw, upgrades, null, 5, ByteString.EMPTY);
    upgrades.trackUpgrades(0, 6, hero);
    assert log.size() == 4 && Arrays.equals(log.get(3), a(6, "none", "none"));
    upgrades.clear();
    upgrades.trackUpgrades(0, 7, hero);
    assert log.size() == 5 && Arrays.equals(log.get(4), a(7, null, null));
    input.active(sample, broken);
    upgrades.readPermanentBuffs();
    assert upgrades.permanentBuffs[0] == null;
    input.active(ByteString.EMPTY, sample);
    upgrades.readPermanentBuffs();
    assert upgrades.permanentBuffs[0].equals(List.of());
    assert Arrays.equals(upgrades.aghanimUpgrades[0], new String[] {"none", "none"});
    System.out.println(
        "OK unknown table and class, corrupt entries, independent resets, empty values and table"
            + " reuse");
  }
}
