package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;
import java.util.*;
import skadistats.clarity.event.Insert;
import skadistats.clarity.model.*;
import skadistats.clarity.processor.entities.*;
import skadistats.clarity.processor.gameevents.OnCombatLogEntry;
import skadistats.clarity.processor.reader.OnMessage;
import skadistats.clarity.processor.reader.OnTickEnd;
import skadistats.clarity.processor.resources.*;
import skadistats.clarity.processor.runner.*;
import skadistats.clarity.processor.stringtables.*;
import skadistats.clarity.source.MappedFileSource;
import skadistats.clarity.wire.dota.common.proto.DOTAModifiers.CDOTAModifierBuffTableEntry;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.CDOTAUserMsg_TE_ProjectileLoc;
import skadistats.clarity.wire.shared.demo.proto.DemoUserMessages.CUserMsg_ParticleManager;

/** Independent network observations for Falcon Rush. Keep launch, particle,
 * caster modifier and damage evidence separate until the replay is checked. */
@UsesEntities @UsesResources @UsesStringTable("ModifierNames")
public final class FalconAudit {
    static void subscribe(BattleAuditRun session, String key) throws Exception {
        var audit = new FalconAudit();
        audit.output = session.open(key);
        session.add(audit, audit::verifyComplete);
    }

    java.io.PrintStream output = System.out;
    @Insert private Resources resources;
    @Insert private StringTables tables;
    @Insert private Entities entities;
    private static final class Echo {
        int owner,anchor;
        float x=Float.NaN,y=Float.NaN,aimX=Float.NaN,aimY=Float.NaN;
    }
    private final Map<Integer,Echo> effects=new LinkedHashMap<>();
    private final List<CDOTAUserMsg_TE_ProjectileLoc> launches=new ArrayList<>();
    private final Set<Integer> activated=new HashSet<>();
    private Entity rules;
    private boolean live,finished;

    @OnEntityCreated public void created(Entity e) {
        if(name(e).endsWith("GamerulesProxy"))rules=e;
    }
    @OnMessage(CDOTAUserMsg_TE_ProjectileLoc.class)
    public void launch(CDOTAUserMsg_TE_ProjectileLoc m) {
        if(!m.getIsAttack()&&m.getSource()==0&&m.hasSourceLoc()&&m.getMoveSpeed()==2000)launches.add(m);
    }
    @OnMessage(CUserMsg_ParticleManager.class)
    public void observe(CUserMsg_ParticleManager m) {
        int id=m.getIndex();
        if(m.hasCreateParticle()){
            var a=m.getCreateParticle();
            var file=resources.getEntryForResourceHandle(a.getParticleNameIndex());
            if(file==null||file.getName()==null||!file.getName().matches("(.*/)?kez_sai_afterimage_tracking([.].*)?"))return;
            Echo echo=new Echo();echo.owner=a.getEntityHandle();
            effects.put(id,echo);
        }
        Echo e=effects.get(id);
        if(e==null)return;
        if(m.hasUpdateParticleTransform()&&m.getUpdateParticleTransform().hasPosition()){
            var cp=m.getUpdateParticleTransform();
            var pos=cp.getPosition();
            if(cp.getControlPoint()==1){e.aimX=pos.getX()+16384;e.aimY=pos.getY()+16384;}
            if(cp.getControlPoint()==4){e.x=pos.getX()+16384;e.y=pos.getY()+16384;}
        }else if(m.hasUpdateParticleEnt()&&m.getUpdateParticleEnt().getControlPoint()==7){
            e.anchor=m.getUpdateParticleEnt().getEntityHandle();
        }
    }
    @OnStringTableEntry("ActiveModifiers")
    public void modifier(Context c,StringTable table,int i,String label,skadistats.clarity.protobuf.ByteString data)throws Exception {
        if(!live||data==null||data.isEmpty())return;
        var e=CDOTAModifierBuffTableEntry.parseFrom(data);
        StringTable names=tables.forName("ModifierNames");
        int idx=e.getModifierClass();
        if(names==null||idx<0||!names.hasIndex(idx)||!"modifier_kez_falcon_rush".equals(names.getNameByIndex(idx)))return;
        if(e.getParent()==e.getCaster()&&activated.add(e.getSerialNum()))
            output.println("buff "+c.getTick()+" "+e.getCaster()+" "+e.getAbility());
    }
    @OnCombatLogEntry public void damage(Context c,CombatLogEntry e) {
        if(live&&e.hasType()&&e.getType().name().equals("DOTA_COMBATLOG_DAMAGE")&&e.hasValue()&&e.getValue()>0&&
                e.hasInflictorName()&&"kez_falcon_rush".equals(e.getInflictorName()))output.println("damage "+c.getTick());
    }
    @OnTickEnd public void tick(Context c,boolean synthetic) {
        try{
            if(finished||rules==null||real(n(rules,"m_pGameRules.m_flGameStartTime"),0)<=0)return;
            live=true;
            int t=c.getTick();
            for(var m:launches){
                var dest=entities.getByHandle(m.getTarget());
                var pos=m.getSourceLoc();
                output.println("shot "+t+" "+m.getHandle()+" "+m.getTarget()+" "+(pos.getX()+16384)+" "+
                    (pos.getY()+16384)+" "+(dest==null?"- -":coord(dest,"X")+" "+coord(dest,"Y")));
            }
            for(var pair:effects.entrySet()){
                Echo e=pair.getValue();
                output.println("particle "+t+" "+pair.getKey()+" "+e.owner+" "+e.anchor+" "+
                    e.x+" "+e.y+" "+e.aimX+" "+e.aimY);
            }
            if(real(n(rules,"m_pGameRules.m_flGameEndTime"),0)>0){live=false;finished=true;}
        }finally{effects.clear();launches.clear();}
    }
    void verifyComplete() throws java.io.IOException {
        if(!finished)throw new IllegalStateException("Incomplete replay");
    }

    public static void main(String[] args)throws Exception {
        FalconAudit observer=new FalconAudit();
        try(var f=new MappedFileSource(args[0])){new SimpleRunner(f).runWith(observer);}
        observer.verifyComplete();
    }
}
