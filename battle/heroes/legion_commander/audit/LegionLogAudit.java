package io.github.fenghanyue.dotareplay;

import java.util.*;
import skadistats.clarity.model.CombatLogEntry;

final class LegionLogAudit implements BattleTrioAudit.Part {
    public String actor() { return "legion_commander"; }
    public List<String> columns() {
        return List.of(
            "legion_commander_overwhelming_odds",
            "legion_commander_press_the_attack",
            "legion_commander_duel");
    }

    public boolean ability(int tick, String skill, CombatLogEntry e) {
        if (!e.isAttackerHero() || e.isAttackerIllusion() || !skill.startsWith(actor()+"_")) return false;
        return true;
    }
}
