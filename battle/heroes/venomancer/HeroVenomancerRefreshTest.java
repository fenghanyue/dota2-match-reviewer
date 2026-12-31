package io.github.fenghanyue.dotareplay;

import skadistats.clarity.wire.dota.common.proto.DOTAModifiers.CDOTAModifierBuffTableEntry;

final class HeroVenomancerRefreshTest {
  public static void main(String[] args) {
    for (String key :
        new String[] {
          "modifier_venomancer_noxious_plague_primary",
          "modifier_venomancer_noxious_plague_contagious",
          "modifier_venomancer_noxious_plague_secondary",
          "modifier_venomancer_venomous_gale"
        }) {
      var feed = new BattleTestFeed();
      feed.clock.active = true;
      var registry = new BattleRegistry(ReplayProfile.OFF);
      var battle = new BattleExport(feed.feed, "dota_v7055", registry);
      var tables = registry.require(BattleStatusInput.class);
      var entry =
          CDOTAModifierBuffTableEntry.newBuilder()
              .setSerialNum(1963)
              .setAbility(9586117)
              .setCaster(7001)
              .setParent(11125125)
              .setDuration(15f)
              .setCreationTime(65.7f);
      battle.modifier(23, key, entry.build());
      assert registry.active("venomancer");
      assert tables.pendingMods.size() == 1;
      battle.modifier(23, key, entry.setStackCount(2).build());
      assert tables.pendingMods.size() == 1 : "stack update";
      battle.modifier(23, key, entry.setCreationTime(65.705f).build());
      assert tables.pendingMods.size() == 1 : "same creation window";
      battle.modifier(23, key, entry.setCreationTime(65.733f).setDuration(11f).build());
      assert tables.pendingMods.size() == 2 : key;
      assert tables.pendingMods.get(0).duration() == 15000;
      assert tables.pendingMods.get(1).duration() == 11000;
      assert tables.endedMods.isEmpty();
      battle.modifier(23, null, null);
      assert tables.endedMods.contains(1963);
      battle.modifier(23, key, entry.setSerialNum(1964).build());
      assert tables.pendingMods.size() == 3;
      assert tables.modifiers.get(23).serial() == 1964;
    }
  }
}
