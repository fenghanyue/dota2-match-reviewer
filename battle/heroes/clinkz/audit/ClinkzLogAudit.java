package io.github.fenghanyue.dotareplay;

import java.util.*;
import skadistats.clarity.model.CombatLogEntry;

final class ClinkzLogAudit implements BattleTrioAudit.Part {
    public String actor() { return "clinkz"; }
    public List<String> columns() {
        return List.of(
            "clinkz_wind_walk",
            "clinkz_burning_army",
            "clinkz_strafe",
            "clinkz_death_pact",
            "clinkz_burning_barrage");
    }
    private final TreeMap<Integer,Integer> volleys=new TreeMap<>();
    private final List<Integer> launches=new ArrayList<>();

    public boolean ability(int tick, String skill, CombatLogEntry e) {
        if (!e.isAttackerHero() || e.isAttackerIllusion() || !skill.startsWith(actor()+"_")) return false;
        if (skill.equals("clinkz_burning_barrage")) volleys.put(tick,0);
        return true;
    }

    public void launch(int tick, String name) {
        if (name.contains("clinkz_searing_arrow_linear_proj")) launches.add(tick);
    }

    public List<String> extra() { return List.of("arrows","channel_tick=arrows"); }
    public List<String> values(String id, Map<String,Integer> counts) {
        // The log can arrive one tick after the first arrow. Never fill a
        // missing wave from the nominal attack count or the hit log.
        for (int tick:launches) {
            Integer key=volleys.floorKey(tick+1);
            if (key==null || tick-key>=65) throw new IllegalStateException(id+" unpaired shot "+tick);
            volleys.merge(key,1,Integer::sum);
        }
        if (counts.getOrDefault("clinkz_burning_barrage",0)!=volleys.size())
            throw new IllegalStateException(id+" ambiguous channel");
        StringJoiner shots=new StringJoiner(" ");
        volleys.forEach((k,v)->shots.add(k+"="+v));
        return List.of(""+launches.size(),volleys.isEmpty()?"-":shots.toString());
    }
}
