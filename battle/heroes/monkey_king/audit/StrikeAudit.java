package io.github.fenghanyue.dotareplay;

import java.util.*;
import java.util.regex.Pattern;
import skadistats.clarity.event.Insert;
import skadistats.clarity.processor.entities.*;
import skadistats.clarity.processor.reader.OnMessage;
import skadistats.clarity.processor.reader.OnTickEnd;
import skadistats.clarity.processor.resources.Resources;
import skadistats.clarity.processor.resources.UsesResources;
import skadistats.clarity.processor.runner.*;
import skadistats.clarity.source.MappedFileSource;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.CDOTAUserMsg_SpectatorPlayerUnitOrders;
import skadistats.clarity.wire.shared.demo.proto.DemoUserMessages.CUserMsg_ParticleManager;

/** Read all point orders and completed Boundless Strike particles independently.
 * Output coordinates are in raw world space. Do not select a cast, project
 * from the click, read an exported radius or look at the damage recipients. */
@UsesEntities @UsesResources
public final class StrikeAudit {
    static void subscribe(BattleAuditRun session, String key) throws Exception {
        var audit = new StrikeAudit();
        audit.output = session.open(key);
        session.add(audit);
    }

    java.io.PrintStream output = System.out;
    private static final Pattern STRIKE=Pattern.compile("(.*/)?monkey_king_strike(_slow_impact)?(\\..*)?");
    @Insert private Entities entities;
    @Insert private Resources resources;
    private static final class Staff {
        int owner;
        final float[] xy=new float[4];
        int controls;
        float radius;
        double facing=Double.NaN;
    }
    private final Map<Integer, Staff> packet=new LinkedHashMap<>();
    private final Map<Integer,Integer> contacts=new HashMap<>();
    private int handle(int index) {
        var e=index>0&&index<16384?entities.getByIndex(index):null;
        return e==null?0:e.getHandle();
    }
    @OnMessage(CDOTAUserMsg_SpectatorPlayerUnitOrders.class)
    public void order(Context ctx,CDOTAUserMsg_SpectatorPlayerUnitOrders o) {
        if(o.getOrderType()!=5||!o.hasPosition())return;
        var pos=o.getPosition();
        for(int index:o.getUnitsList())output.println("O "+ctx.getTick()+" "+handle(index)+" "+
            handle(o.getAbilityId())+" "+pos.getX()+" "+pos.getY());
    }
    @OnMessage(CUserMsg_ParticleManager.class)
    public void particle(Context ctx,CUserMsg_ParticleManager m) {
        int id=m.getIndex();
        if(m.hasCreateParticle()){
            var info=m.getCreateParticle();
            var entry=resources.getEntryForResourceHandle(info.getParticleNameIndex());
            if(entry==null||entry.getName()==null)return;
            var matched=STRIKE.matcher(entry.getName());
            if(!matched.matches())return;
            if(matched.group(2)!=null){
                contacts.put(id,info.getEntityHandle());
                return;
            }
            var s=new Staff();
            s.owner=info.getEntityHandleForModifiers();
            if(packet.put(id,s)!=null)throw new IllegalStateException("Particle index reused in one packet");
        }
        // A secondary contact locates a unit centre. It is not a damage
        // amount and is never used to recover either endpoint.
        if(m.hasUpdateParticleEnt()&&contacts.containsKey(id)){
            var t=m.getUpdateParticleEnt();
            if(t.getControlPoint()==0&&t.hasFallbackPosition()){
                var p=t.getFallbackPosition();
                output.println("H "+ctx.getTick()+" "+contacts.remove(id)+" "+t.getEntityHandle()+
                    " "+p.getX()+" "+p.getY());
            }
        }
        var s=packet.get(id);
        if(s==null)return;
        if(m.hasUpdateParticleTransform()){
            var t=m.getUpdateParticleTransform();
            int cp=t.getControlPoint();
            if((cp==0||cp==1)&&t.hasPosition()){
                s.xy[cp*2]=t.getPosition().getX();
                s.xy[cp*2+1]=t.getPosition().getY();
                s.controls|=1<<cp;
                if(cp==0&&t.hasOrientation()){
                    var q=t.getOrientation();
                    s.facing=2*Math.atan2(q.getZ(),q.getW());
                }
            }
        }
        if(m.hasSetParticleFowProperties()){
            var f=m.getSetParticleFowProperties();
            if(f.getFowControlPoint()==0&&f.getFowControlPoint2()==1)s.radius=f.getFowRadius();
        }
    }
    @OnTickEnd public void finish(Context ctx,boolean synthetic) {
        for(var s:packet.values())output.println("S "+ctx.getTick()+" "+s.owner+" "+s.controls+" "+
            s.xy[0]+" "+s.xy[1]+" "+s.xy[2]+" "+s.xy[3]+" "+s.radius+" "+s.facing);
        contacts.clear();
        packet.clear();
    }
    public static void main(String[] args)throws Exception {
        try(var file=new MappedFileSource(args[0])){new SimpleRunner(file).runWith(new StrikeAudit());}
    }
}
