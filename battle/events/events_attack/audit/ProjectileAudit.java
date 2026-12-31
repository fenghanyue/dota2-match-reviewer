package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.event.Insert;
import skadistats.clarity.model.*;
import skadistats.clarity.processor.entities.*;
import skadistats.clarity.processor.gameevents.OnCombatLogEntry;
import skadistats.clarity.processor.reader.OnMessage;
import skadistats.clarity.processor.reader.OnTickEnd;
import skadistats.clarity.processor.resources.Resources;
import skadistats.clarity.processor.resources.UsesResources;
import skadistats.clarity.processor.runner.*;
import skadistats.clarity.source.MappedFileSource;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;

/** Read launch messages directly, without cast matching or flight simulation.
 * Ordinary attacks are restricted to the selected ten heroes. Spell launches
 * can come from other units, including the previous target of a ricochet. */
@UsesEntities @UsesResources
public final class ProjectileAudit {
    static void subscribe(BattleAuditRun session, String key) throws Exception {
        var audit = new ProjectileAudit();
        audit.output = session.open(key);
        session.add(audit, audit::verifyComplete);
    }

    java.io.PrintStream output = System.out;
    @Insert private Entities entities;
    @Insert private Resources resources;
    private Entity rules,players;
    private int start=-1,initial;
    private boolean finished;
    private record Shot(int id,int source,int target,int ability,int speed,boolean attack,long particle,Float x,Float y) {}
    private final List<Shot> shots=new ArrayList<>();
    private final Map<Integer,int[]> removed=new HashMap<>();

    @OnEntityCreated public void create(Entity e) {
        if(name(e).endsWith("GamerulesProxy"))rules=e;
        if(name(e).equals("CDOTA_PlayerResource"))players=e;
    }
    // An entity can be deleted in the same packet that
    // creates its projectile. Read its last coordinates before deletion.
    @OnEntityDeleted public void deleted(Entity e) {
        if(finished||start<0)return;
        Float x=coord(e,"X"),y=coord(e,"Y");
        if(x!=null&&y!=null)removed.put(e.getHandle(),new int[]{Math.round(x),Math.round(y)});
    }
    @OnMessage(CDOTAUserMsg_TE_Projectile.class)
    public void launch(CDOTAUserMsg_TE_Projectile m) {
        shots.add(new Shot(m.getHandle(),m.getSource(),m.getTarget(),m.getAbility(),m.getMoveSpeed(),
            m.getIsAttack(),m.getParticleSystemHandle(),null,null));
    }
    @OnMessage(CDOTAUserMsg_TE_ProjectileLoc.class)
    public void located(CDOTAUserMsg_TE_ProjectileLoc m) {
        if(!m.hasSourceLoc())return;
        var xyz=m.getSourceLoc();
        shots.add(new Shot(m.getHandle(),m.getSource(),m.getTarget(),0,m.getMoveSpeed(),m.getIsAttack(),
            m.getParticleSystemHandle(),xyz.getX()+16384,xyz.getY()+16384));
    }
    @OnCombatLogEntry public void damage(CombatLogEntry e) {
        if(finished||start<0||!e.hasType()||!e.getType().name().equals("DOTA_COMBATLOG_DAMAGE")||
                !e.hasValue()||e.getValue()<=0||!e.hasInflictorName())return;
        String effect=e.getInflictorName();
        if(effect==null||!BattleAuditRegistry.DAMAGE.contains(effect))return;
        String target=e.hasTargetName()?e.getTargetName():null;
        // Damage logs name a unit type. Never infer a particular recipient
        // from two identically named creeps, or count launches as hits.
        boolean unit=target!=null&&(target.startsWith("npc_dota_creep_goodguys_")||
            target.startsWith("npc_dota_creep_badguys_")||target.startsWith("npc_dota_goodguys_siege")||
            target.startsWith("npc_dota_badguys_siege")||target.startsWith("npc_dota_neutral_")||
            target.equals("npc_dota_roshan")||target.equals("npc_dota_miniboss"));
        output.println("damage "+effect+" "+(unit?1:0));
    }
    private String resource(long h) {
        var entry=resources.getEntryForResourceHandle(h);
        if(entry==null||entry.getName()==null)return "-";
        String s=entry.getName();
        return s.substring(s.lastIndexOf('/')+1).split("\\.",2)[0];
    }
    @OnTickEnd public void observe(Context c,boolean synthetic) {
        try {
            if(finished||rules==null||players==null||real(n(rules,"m_pGameRules.m_flGameStartTime"),0)<=0)return;
            int paused=integer(n(rules,"m_pGameRules.m_nTotalPausedTicks"),0);
            if(start<0){start=c.getTick();initial=paused;}
            if(real(n(rules,"m_pGameRules.m_flGameEndTime"),0)>0)finished=true;
            if(shots.isEmpty())return;
            int ms=(int)Math.round((c.getTick()-start-paused+initial)*(double)c.getMillisPerTick());
            Set<Integer> heroes=new HashSet<>();
            for(int i=0;i<10;i++)
                heroes.add(integer(n(players,"m_vecPlayerTeamData."+SHORT[i]+".m_hSelectedHero"),-1));
            for(var m:shots){
                if(m.attack&&!heroes.contains(m.source))continue;
                Float x=m.x,y=m.y;
                if(x==null&&m.source>0&&m.source<16777215){
                    Entity owner=entities.getByHandle(m.source);
                    if(owner!=null){x=coord(owner,"X");y=coord(owner,"Y");}
                }
                int[] last=removed.get(m.source);
                boolean ended=last!=null&&x==null;
                if(ended){x=(float)last[0];y=(float)last[1];}
                output.println(c.getTick()+" "+ms+" "+m.id+" "+m.source+" "+m.target+" "+m.ability+" "+
                    m.speed+" "+(m.attack?0:1)+" "+(x==null?0:Math.round(x))+" "+(y==null?0:Math.round(y))+
                    " "+(ended?"removed":m.x!=null?"position":"entity")+" "+(m.attack?"-":resource(m.particle)));
            }
        }finally{shots.clear();removed.clear();}
    }
    void verifyComplete() throws java.io.IOException {
        if(!finished||output.checkError())throw new IOException("Incomplete projectile observation");
    }

    public static void main(String[] args)throws Exception {
        var audit=new ProjectileAudit();
        try(var raw=new MappedFileSource(args[0])){new SimpleRunner(raw).runWith(audit);}
        audit.verifyComplete();
    }
}
