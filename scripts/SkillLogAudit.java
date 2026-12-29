package io.github.fenghanyue.dotareplay;

import java.io.IOException;
import java.util.*;
import skadistats.clarity.Clarity;
import skadistats.clarity.event.Insert;
import skadistats.clarity.model.CombatLogEntry;
import skadistats.clarity.model.StringTable;
import skadistats.clarity.processor.gameevents.OnCombatLogEntry;
import skadistats.clarity.processor.runner.SimpleRunner;
import skadistats.clarity.processor.stringtables.*;
import skadistats.clarity.source.MappedFileSource;
import skadistats.clarity.wire.dota.common.proto.DOTAModifiers.CDOTAModifierBuffTableEntry;
import skadistats.clarity.wire.dota.common.proto.DOTAModifiers.DOTA_MODIFIER_ENTRY_TYPE;

/** Compare original casts, combat-log applications and distinct network
 * modifiers. Deliberately independent of BattleExport and its associations. */
@UsesStringTable("ModifierNames")
public final class SkillLogAudit {
    @Insert private StringTables tables;
    private final Map<String,int[]> counts = new TreeMap<>();
    private final Set<Integer> serials = new HashSet<>();
    private final Set<String> skills;
    private boolean live, ended;

    private SkillLogAudit(Set<String> skills) { this.skills = skills; }

    private boolean tracked(String name) {
        return name != null && skills.stream().anyMatch(name::startsWith);
    }

    private void record(String key, int column) {
        counts.computeIfAbsent(key, ignored -> new int[5])[column]++;
    }

    @UsesStringTable("CombatLogNames")
    @OnCombatLogEntry public void log(CombatLogEntry e) {
        if (!e.hasType()) return;
        switch (e.getType()) {
            case DOTA_COMBATLOG_GAME_STATE -> {
                if (e.getValue() == 5) live = true;
                if (e.getValue() == 6) ended = true;
            }
            case DOTA_COMBATLOG_ABILITY -> {
                if (!live || ended || !e.hasInflictorName() || !e.hasAttackerName() ||
                        !e.isAttackerHero() || e.isAttackerIllusion()) return;
                String skill = e.getInflictorName(), actor = e.getAttackerName();
                if (tracked(skill) && actor != null && actor.startsWith("npc_dota_hero_") &&
                        skill.startsWith(actor.substring("npc_dota_hero_".length()) + "_")) record(skill, 0);
            }
            case DOTA_COMBATLOG_MODIFIER_ADD -> {
                if (!live || ended || !e.hasInflictorName()) return;
                String name = e.getInflictorName();
                if (name != null && name.startsWith("modifier_") && tracked(name.substring(9)))
                    record(name, !e.isTargetHero() ? 3 : e.isTargetIllusion() ? 2 : 1);
            }
            default -> {}
        }
    }

    @OnStringTableEntry("ActiveModifiers")
    public void modifier(StringTable table, int index, String key,
                         skadistats.clarity.protobuf.ByteString raw) throws IOException {
        if (!live || ended || raw == null || raw.isEmpty()) return;
        var m = CDOTAModifierBuffTableEntry.parseFrom(raw);
        if (m.getEntryType() != DOTA_MODIFIER_ENTRY_TYPE.DOTA_MODIFIER_ENTRY_TYPE_ACTIVE) return;
        StringTable names = tables.forName("ModifierNames");
        int id = m.getModifierClass();
        if (names == null || id < 0 || !names.hasIndex(id)) return;
        String name = names.getNameByIndex(id);
        if (name != null && name.startsWith("modifier_") && tracked(name.substring(9)) &&
                serials.add(m.getSerialNum())) record(name, 4);
    }

    public static void main(String[] args) throws Exception {
        if (args.length < 2) throw new IllegalArgumentException("SkillLogAudit hero[,hero...] file.dem ...");
        Set<String> skills = new HashSet<>();
        for (String hero : args[0].split(",")) skills.add(hero + "_");
        System.out.println("match\tkey\tcasts\theroAdds\tillusionAdds\totherAdds\tserials");
        for (int i = 1; i < args.length; i++) {
            var audit = new SkillLogAudit(skills);
            long match;
            try (var src = new MappedFileSource(args[i])) {
                match = Clarity.infoForSource(src).getGameInfo().getDota().getMatchId();
            }
            try (var src = new MappedFileSource(args[i])) {
                new SimpleRunner(src).runWith(audit);
            }
            if (!audit.live || !audit.ended) throw new IOException("Missing match boundaries in " + args[i]);
            audit.counts.forEach((key, n) -> System.out.printf("%d\t%s\t%d\t%d\t%d\t%d\t%d%n",
                match, key, n[0], n[1], n[2], n[3], n[4]));
        }
    }
}
