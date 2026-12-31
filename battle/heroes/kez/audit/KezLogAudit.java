package io.github.fenghanyue.dotareplay;

import java.util.*;
import skadistats.clarity.model.CombatLogEntry;

final class KezLogAudit implements BattleTrioAudit.Part {
    public String actor() { return "kez"; }
    public List<String> columns() {
        return List.of(
            "kez_switch_weapons",
            "kez_echo_slash",
            "kez_grappling_claw",
            "kez_falcon_rush",
            "kez_raptor_dance",
            "kez_ravens_veil",
            "kez_shodo_sai",
            "kez_shodo_sai_parry_cancel",
            "kez_talon_toss");
    }
    private int unit,tree;

    public boolean ability(int tick, String skill, CombatLogEntry e) {
        if (!e.isAttackerHero() || e.isAttackerIllusion() || !skill.startsWith(actor()+"_")) return false;
        if (skill.equals("kez_grappling_claw")) {
            if (e.hasTargetName()) unit++; else tree++;
        }
        return true;
    }

    public List<String> extra() { return List.of("unit","tree"); }
    public List<String> values(String id, Map<String,Integer> counts) {
        return List.of(""+unit,""+tree);
    }
}
