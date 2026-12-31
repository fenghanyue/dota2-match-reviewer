package io.github.fenghanyue.dotareplay;

/** Entity class, unit definition and combat-log side of a lane creep. */
final class ReplayLaneUnits {
  // CombatLogNames carries lane and attack type, EntityNames just the lane class.
  static boolean laneTarget(String log, String actual, int team) {
    if (!actual.equals("npc_dota_creep_lane") || (team != 2 && team != 3)) return false;
    String prefix = team == 2 ? "npc_dota_creep_goodguys_" : "npc_dota_creep_badguys_";
    return log.startsWith(prefix) && (log.endsWith("melee") || log.endsWith("ranged"));
  }

  static int kind(String type, String name, int team) {
    if (name == null) return -1;
    if (team != 2 && team != 3) return -1;
    if (type.equals("CDOTA_BaseNPC_Creep_Siege")) return 3;
    if (!type.equals("CDOTA_BaseNPC_Creep_Lane")) return -1;
    if (name.contains("_flagbearer")) return 2;
    if (name.contains("_ranged")) return 1;
    return name.contains("_melee") ? 0 : -1;
  }
}
