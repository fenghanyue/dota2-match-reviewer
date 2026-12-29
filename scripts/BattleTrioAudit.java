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
    @Insert private Resources resources;
    private int start=-1,end=-1;
    private final TreeMap<Integer,Integer> volleys=new TreeMap<>();
    private final List<Integer> launches=new ArrayList<>();
    private final Map<String,Integer> counts=new TreeMap<>();
    private int unit,tree;

    @OnCombatLogEntry public void combat(Context c,CombatLogEntry e) {
        if (!e.hasType()) return;
        int tick=c.getTick();
        String kind=e.getType().name();
        if (kind.equals("DOTA_COMBATLOG_GAME_STATE")) {
            if (e.getValue()==5) start=tick;
            if (e.getValue()==6) end=tick;
        }
        if (start<0 || end>=0 || !kind.equals("DOTA_COMBATLOG_ABILITY") ||
            !e.hasInflictorName() || !e.hasAttackerName() || !e.isAttackerHero() || e.isAttackerIllusion()) return;
        String actor=e.getAttackerName().replaceFirst("^npc_dota_hero_","");
        if (!actor.equals("kez") && !actor.equals("legion_commander") && !actor.equals("clinkz")) return;
        String skill=e.getInflictorName();
        if (!skill.startsWith(actor+"_")) return;
        counts.merge(skill,1,Integer::sum);
        if (skill.equals("kez_grappling_claw")) {
            if (e.hasTargetName()) unit++; else tree++;
        }
        if (skill.equals("clinkz_burning_barrage")) volleys.put(tick,0);
    }

    @OnMessage(CDOTAUserMsg_CreateLinearProjectile.class)
    public void launch(Context c, CDOTAUserMsg_CreateLinearProjectile m) {
        var r=resources.getEntryForResourceHandle(m.getParticleIndex());
        if (r!=null && r.getName()!=null && r.getName().contains("clinkz_searing_arrow_linear_proj"))
            launches.add(c.getTick());
    }

    private void report(String id) {
        if (start<0 || end<start || counts.isEmpty()) throw new IllegalStateException(id+" missing match or hero");
        // The log can arrive one tick after the first arrow. Never fill a
        // missing wave from the nominal attack count or the hit log.
        for (int tick:launches) {
            Integer key=volleys.floorKey(tick+1);
            if (key==null || tick-key>=65) throw new IllegalStateException(id+" unpaired shot "+tick);
            volleys.merge(key,1,Integer::sum);
        }
        if (counts.getOrDefault("clinkz_burning_barrage",0)!=volleys.size())
            throw new IllegalStateException(id+" ambiguous channel");
        StringJoiner row=new StringJoiner("\t").add(id);
        for (String key:KEYS) row.add(counts.getOrDefault(key,0).toString());
        row.add(""+unit).add(""+tree).add(""+launches.size());
        StringJoiner shots=new StringJoiner(" ");
        volleys.forEach((k,v)->shots.add(k+"="+v));
        System.out.println(row.add(volleys.isEmpty()?"-":shots.toString()));
    }

    private static final List<String> KEYS=List.of("legion_commander_overwhelming_odds","legion_commander_press_the_attack",
        "legion_commander_duel","kez_switch_weapons","kez_echo_slash","kez_grappling_claw","kez_falcon_rush",
        "kez_raptor_dance","kez_ravens_veil","kez_shodo_sai","kez_shodo_sai_parry_cancel","kez_talon_toss",
        "clinkz_wind_walk","clinkz_burning_army","clinkz_strafe","clinkz_death_pact","clinkz_burning_barrage");
    public static void main(String[] args) throws Exception {
        System.out.println("id\t"+String.join("\t",KEYS)+"\tunit\ttree\tarrows\tchannel_tick=arrows");
        for (String path:args) try (var source=new MappedFileSource(path)){
            BattleTrioAudit r=new BattleTrioAudit();
            new SimpleRunner(source).runWith(r);
            r.report(Path.of(path).getFileName().toString().split("[_.]",2)[0]);
        }
    }
}
