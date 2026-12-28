package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayExport.*;
import skadistats.clarity.model.*;
import skadistats.clarity.processor.entities.*;
import skadistats.clarity.processor.runner.*;
import skadistats.clarity.source.MappedFileSource;
import skadistats.clarity.processor.gameevents.OnCombatLogEntry;

/** Raw DEM proof for missile removals: time, tick, and attacking unit. A missile
 * usually destroys itself on impact; an opposing hero is separate evidence. */
@UsesEntities
public final class HomingMissileAudit {
    private Entity rules;
    @OnEntityCreated public void create(Entity e) {
        if(name(e).endsWith("GamerulesProxy"))rules=e;
    }
    @OnCombatLogEntry public void combat(Context c,CombatLogEntry e) {
        if(rules==null||!e.hasTargetName()||!e.hasTimestamp()||
           !e.getType().name().equals("DOTA_COMBATLOG_DEATH")||
           !"npc_dota_gyrocopter_homing_missile".equals(e.getTargetName()))return;
        double start=real(n(rules,"m_pGameRules.m_flGameStartTime"),0);
        if(start<=0)return;
        System.out.printf("%d %d %s%n",c.getTick(),Math.round((e.getTimestamp()-start)*1000),
           e.hasAttackerName()?e.getAttackerName():"?");
    }
    public static void main(String[] args)throws Exception{
        try(var raw=new MappedFileSource(args[0])){new SimpleRunner(raw).runWith(new HomingMissileAudit());}
        if(System.out.checkError())throw new java.io.IOException("Incomplete DEM observation");
    }
}
