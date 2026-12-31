package io.github.fenghanyue.dotareplay;

/** Identify wild units separately from summons that reuse a neutral network class. */
final class ReplayNeutralUnits {
  static int kind(String type, String name, int team, boolean ancient) {
    if (name == null || team != 4) return -1;
    if (type.equals("CDOTA_Unit_Roshan")) return 6;
    if (type.equals("CDOTA_Unit_Miniboss")) return 7;
    // Summons such as Lycan wolves use the neutral network class too.
    if (type.equals("CDOTA_BaseNPC_Creep_Neutral")
        && (name.startsWith("npc_dota_neutral_")
            || name.equals("npc_dota_dark_troll_warlord_skeleton_warrior"))) return ancient ? 5 : 4;
    return -1;
  }
}
