package io.github.fenghanyue.dotareplay;

import java.util.Arrays;
import java.util.HashMap;
import java.util.Map;

final class InventoryInteractionsTest {
  public static void main(String[] args) throws Exception {
    var active = new HashMap<String, Integer>();
    for (String name :
        new String[] {
          "modifier_item_ultimate_scepter",
          "modifier_item_moon_shard",
          "modifier_item_aghanims_shard_wait_for_upgrade_selected",
          "modifier_pudge_flesh_heap_block",
          "modifier_silencer_glaives_of_wisdom_buff",
          "modifier_silencer_brain_drain_permanent_debuff",
          "modifier_legion_commander_duel"
        }) BattleProviders.permanent(active, name, 17, ReplayProfile.OFF);
    BattleProviders.permanent(active, "modifier_pudge_innate_graft_flesh", 0, ReplayProfile.OFF);
    assert active.isEmpty();
    BattleProviders.permanent(
        active, "modifier_item_ultimate_scepter_consumed", 0, ReplayProfile.OFF);
    assert active.remove("ultimate_scepter_2") == 1;
    BattleProviders.permanent(
        active, "modifier_item_ultimate_scepter_consumed_alchemist", 0, ReplayProfile.OFF);
    BattleProviders.permanent(active, "modifier_item_moon_shard_consumed", 0, ReplayProfile.OFF);
    BattleProviders.permanent(active, "modifier_item_aghanims_shard", 0, ReplayProfile.OFF);
    BattleProviders.permanent(active, "modifier_pudge_innate_graft_flesh", 7, ReplayProfile.OFF);
    BattleProviders.permanent(active, "modifier_silencer_brain_drain", 19, ReplayProfile.OFF);
    BattleProviders.permanent(
        active, "modifier_legion_commander_duel_damage_boost", 48, ReplayProfile.OFF);
    assert active.equals(
        Map.of(
            "ultimate_scepter_2",
            1,
            "moon_shard",
            1,
            "aghanims_shard",
            1,
            "flesh_heap",
            7,
            "int_stolen",
            19,
            "duel_damage",
            48));
    // Invoker's two independent choices, pending activation and sold Scepter.
    String[] orbs = {"none", "quas", "wex", "exort"};
    for (int s = 0; s < orbs.length; s++)
      for (int m = 0; m < orbs.length; m++)
        assert Arrays.equals(
            ReplayUpgrades.upgrades("invoker", active, false, s, m),
            new String[] {orbs[s], orbs[m]});
    assert Arrays.equals(
        ReplayUpgrades.upgrades("invoker", Map.of("aghanims_shard", 1), false, 3, 2),
        new String[] {"none", "wex"});
    assert Arrays.equals(
        ReplayUpgrades.upgrades("invoker", Map.of(), true, 1, 0), new String[] {"quas", "none"});
    assert Arrays.equals(
        ReplayUpgrades.upgrades("invoker", active, false, null, 77),
        new String[] {"active", "active"});
    // Ordinary heroes have ID 0 even with active upgrades. An Alchemist
    // gift/consumed Scepter can be active with no item in the main slots.
    assert Arrays.equals(
        ReplayUpgrades.upgrades("axe", active, false, 0, 0), new String[] {"active", "active"});
    assert Arrays.equals(
        ReplayUpgrades.upgrades("axe", Map.of(), true, 0, 0), new String[] {"active", "none"});
    assert Arrays.equals(
        ReplayUpgrades.upgrades("axe", Map.of(), false, 1, 2), new String[] {"none", "none"});
  }
}
