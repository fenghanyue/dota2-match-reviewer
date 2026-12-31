package io.github.fenghanyue.dotareplay;

import java.nio.file.Path;
import java.util.*;
import skadistats.clarity.event.Insert;
import skadistats.clarity.model.CombatLogEntry;
import skadistats.clarity.processor.gameevents.OnCombatLogEntry;
import skadistats.clarity.processor.reader.OnMessage;
import skadistats.clarity.processor.resources.Resources;
import skadistats.clarity.processor.resources.UsesResources;
import skadistats.clarity.processor.runner.Context;
import skadistats.clarity.processor.runner.SimpleRunner;
import skadistats.clarity.source.MappedFileSource;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.CDOTAUserMsg_CreateLinearProjectile;

/** Check the raw packets independently of BattleExport and the map. */
@UsesResources
public final class BattleTrioAudit {
    interface Part {
        String actor();
        List<String> columns();
        boolean ability(int tick, String skill, CombatLogEntry event);
        default void launch(int tick, String name) {}
        default List<String> extra() { return List.of(); }
        default List<String> values(String id, Map<String,Integer> counts) { return List.of(); }
    }

    @Insert private Resources resources;
    private int start=-1,end=-1;
    private final List<Part> columns=BattleAuditRegistry.columns();
    private final Map<String,Part> owners=new HashMap<>();
    private final Map<String,Integer> counts=new TreeMap<>();

    BattleTrioAudit() {
        for (Part part : columns) {
            if (owners.put(part.actor(), part) != null) throw new IllegalStateException(part.actor());
        }
    }

    @OnCombatLogEntry public void combat(Context c,CombatLogEntry e) {
        if (!e.hasType()) return;
        int tick=c.getTick();
        String kind=e.getType().name();
        if (kind.equals("DOTA_COMBATLOG_GAME_STATE")) {
            if (e.getValue()==5) start=tick;
            if (e.getValue()==6) end=tick;
        }
        if (start<0 || end>=0 || !kind.equals("DOTA_COMBATLOG_ABILITY") ||
            !e.hasInflictorName() || !e.hasAttackerName()) return;
        String actor=e.getAttackerName().replaceFirst("^npc_dota_hero_","");
        Part owner=owners.get(actor);
        String skill=e.getInflictorName();
        if (owner!=null && owner.ability(tick,skill,e)) counts.merge(skill,1,Integer::sum);
    }

    @OnMessage(CDOTAUserMsg_CreateLinearProjectile.class)
    public void launch(Context c, CDOTAUserMsg_CreateLinearProjectile m) {
        var r=resources.getEntryForResourceHandle(m.getParticleIndex());
        if (r!=null && r.getName()!=null) {
            for (Part part : columns) part.launch(c.getTick(),r.getName());
        }
    }

    private void report(String id) {
        if (start<0 || end<start || counts.isEmpty()) throw new IllegalStateException(id+" missing match or hero");
        StringJoiner row=new StringJoiner("\t").add(id);
        for (Part part : columns) for (String key : part.columns()) row.add(counts.getOrDefault(key,0).toString());
        var summary=Collections.unmodifiableMap(counts);
        for (Part part : columns) part.values(id,summary).forEach(row::add);
        System.out.println(row);
    }

    public static void main(String[] args) throws Exception {
        StringJoiner header=new StringJoiner("\t").add("id");
        var schema=BattleAuditRegistry.columns();
        for (Part part : schema) part.columns().forEach(header::add);
        for (Part part : schema) part.extra().forEach(header::add);
        System.out.println(header);
        for (String path:args) try (var source=new MappedFileSource(path)){
            BattleTrioAudit r=new BattleTrioAudit();
            new SimpleRunner(source).runWith(r);
            r.report(Path.of(path).getFileName().toString().split("[_.]",2)[0]);
        }
    }
}
