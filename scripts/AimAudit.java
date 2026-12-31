package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.coord;
import java.util.*;
import skadistats.clarity.event.Insert;
import skadistats.clarity.model.Entity;
import skadistats.clarity.processor.entities.*;
import skadistats.clarity.processor.reader.OnMessage;
import skadistats.clarity.processor.reader.OnTickEnd;
import skadistats.clarity.processor.runner.*;
import skadistats.clarity.source.MappedFileSource;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;

/** Compare nearby unit and ground orders with a real linear launch.
 * Pass the packet tick, source, ability and target handles from a cast.
 * Only the test reader knows the selected tick. Pass --orders instead of
 * a tick to emit every selected unit's inputs, including moves and stops. */
@UsesEntities
public final class AimAudit {
    static void subscribe(BattleAuditRun session, String key) throws Exception {
        var audit = new AimAudit(-1,0,0,0);
        audit.output = session.open(key);
        session.add(audit);
    }

    java.io.PrintStream output = System.out;
    @Insert private Entities entities;
    private final int tick,source,ability,target;
    private int unitTick=-1,groundTick=-1;
    private double clickX,clickY;
    private final List<CDOTAUserMsg_CreateLinearProjectile> launches=new ArrayList<>();

    AimAudit(int tick,int source,int ability,int target) {
        this.tick=tick;this.source=source;this.ability=ability;this.target=target;
    }
    private int handle(int index) {
        Entity e=index>0&&index<16384?entities.getByIndex(index):null;
        return e==null?0:e.getHandle();
    }
    @OnMessage(CDOTAUserMsg_SpectatorPlayerUnitOrders.class)
    public void order(Context ctx,CDOTAUserMsg_SpectatorPlayerUnitOrders o) {
        int t=ctx.getTick();
        if(tick<0){
            for(int i=0;i<o.getUnitsCount();i++){
                int actor=handle(o.getUnits(i));
                if(actor!=0)output.println(t+" "+actor+" "+handle(o.getAbilityId())+" "+o.getOrderType()
                    +" "+handle(o.getTargetIndex())+" "+o.getUnitsCount()+" "+(o.getQueue()?1:0)
                    +" "+(o.hasPosition()?1:0)+" "+o.getSequenceNumber());
            }
            return;
        }
        if(t<tick-90||t>tick||!o.hasAbilityId()||handle(o.getAbilityId())!=ability)return;
        boolean selected=false;
        for(int i=0;i<o.getUnitsCount();i++)if(handle(o.getUnits(i))==source)selected=true;
        if(!selected)return;
        if(o.getOrderType()==6&&handle(o.getTargetIndex())==target)unitTick=t;
        if(o.getOrderType()==5&&o.hasPosition()){
            groundTick=t;
            clickX=o.getPosition().getX()+16384;
            clickY=o.getPosition().getY()+16384;
        }
    }
    @OnMessage(CDOTAUserMsg_CreateLinearProjectile.class)
    public void launch(Context ctx,CDOTAUserMsg_CreateLinearProjectile m) {
        if(ctx.getTick()==tick&&handle(m.getEntindex())==source)launches.add(m);
    }
    private static double gap(double direction,double x,double y) {
        return Math.abs(Math.IEEEremainder(Math.toDegrees(direction-Math.atan2(y,x)),360));
    }
    @OnTickEnd public void report(Context ctx,boolean synthetic) {
        if(ctx.getTick()!=tick||synthetic)return;
        Entity hero=entities.getByHandle(target);
        Float x=coord(hero,"X"),y=coord(hero,"Y");
        if(unitTick<0||groundTick<0||x==null||y==null||launches.isEmpty())
            throw new IllegalStateException("Need both orders, a visible target position and a launch");
        for(var m:launches){
            var v=m.getVelocity();
            double angle=Math.atan2(v.getY(),v.getX());
            double ox=m.getOrigin().getX()+16384,oy=m.getOrigin().getY()+16384;
            output.printf(Locale.ROOT,"%d %d %d %.3f %.3f%n",unitTick,groundTick,tick,
                gap(angle,x-ox,y-oy),gap(angle,clickX-ox,clickY-oy));
        }
    }
    public static void main(String[] args)throws Exception {
        var reader=args.length==2 && args[1].equals("--orders") ? new AimAudit(-1,0,0,0)
            : new AimAudit(Integer.parseInt(args[1]),Integer.parseInt(args[2]),
                Integer.parseInt(args[3]),Integer.parseInt(args[4]));
        try(var file=new MappedFileSource(args[0])){new SimpleRunner(file).runWith(reader);}
    }
}
