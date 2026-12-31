package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.event.Insert;
import skadistats.clarity.model.*;
import skadistats.clarity.processor.entities.*;
import skadistats.clarity.processor.reader.OnTickEnd;
import skadistats.clarity.processor.runner.*;
import skadistats.clarity.processor.stringtables.*;
import skadistats.clarity.source.MappedFileSource;
import skadistats.clarity.wire.dota.common.proto.DOTAModifiers.CDOTAModifierBuffTableEntry;
import skadistats.clarity.wire.dota.common.proto.DOTAModifiers.DOTA_MODIFIER_ENTRY_TYPE;

/** Inspect both ends of a tether or charge directly in the modifier table.
 * Do not consume combat logs, orders, or the exporter's associations. */
@UsesEntities @UsesStringTable("ModifierNames")
public final class ConnectionAudit {
    static void subscribe(BattleAuditRun session, String key) throws Exception {
        var audit = new ConnectionAudit();
        audit.output = session.open(key);
        session.add(audit, audit::verifyComplete);
    }

    java.io.PrintStream output = System.out;
    @Insert private StringTables tables;
    @Insert private Entities entities;
    private Entity rules;
    private int first=-1,base;
    private boolean done;
    private record State(String name,int serial,int parent,int caster,int ability) {}
    private record Change(State state,boolean added) {}
    private final Map<Integer,State> active=new HashMap<>();
    private final List<Change> changes=new ArrayList<>();
    private static final Set<String> watched=BattleAuditRegistry.CONNECTIONS;

    @OnEntityCreated public void create(Entity e) {
        if(name(e).endsWith("GamerulesProxy"))rules=e;
    }
    @OnStringTableEntry("ActiveModifiers")
    public void sample(StringTable table,int i,String label,skadistats.clarity.protobuf.ByteString data)throws IOException {
        if(done)return;
        var x=data!=null&&!data.isEmpty()?CDOTAModifierBuffTableEntry.parseFrom(data):null;
        State old=active.get(i);
        boolean live=x!=null&&x.getEntryType()==DOTA_MODIFIER_ENTRY_TYPE.DOTA_MODIFIER_ENTRY_TYPE_ACTIVE;
        if(old!=null&&live&&x.getSerialNum()==old.serial&&x.getParent()==old.parent)return;
        if(old!=null){changes.add(new Change(old,false));active.remove(i);}
        if(!live)return;
        StringTable names=tables.forName("ModifierNames");
        int id=x.getModifierClass();
        if(names==null||id<0||!names.hasIndex(id))return;
        String name=names.getNameByIndex(id);
        if(name==null||!watched.contains(name))return;
        var state=new State(name,x.getSerialNum(),x.getParent(),x.getCaster(),x.getAbility());
        active.put(i,state);
        changes.add(new Change(state,true));
    }
    private String info(int id) {
        Entity e=id<=0||id>=16777215?null:entities.getByHandle(id);
        if(e==null)return "- 0 0 0";
        int i=integer(n(e,"m_iUnitNameStringTableIndex"),-1);
        var names=tables.forName("UnitNames");
        String k=names!=null&&i>=0&&names.hasIndex(i)?names.getNameByIndex(i):"-";
        return k+" "+coord(e,"X")+" "+coord(e,"Y")+" "+integer(n(e,"m_iHealth"),0);
    }
    @UsesStringTable("UnitNames") @OnTickEnd public void tick(Context c,boolean synthetic) {
        try {
            if(done||rules==null||real(n(rules,"m_pGameRules.m_flGameStartTime"),0)<=0)return;
            int total=integer(n(rules,"m_pGameRules.m_nTotalPausedTicks"),0),tick=c.getTick();
            if(first<0){first=tick;base=total;}
            if(real(n(rules,"m_pGameRules.m_flGameEndTime"),0)>0)done=true;
            int ms=(int)Math.round((tick-first-total+base)*(double)c.getMillisPerTick());
            for(var e:changes) {
                var r=e.state;
                output.println(tick+" "+ms+" "+(e.added?"start":"end")+" "+r.name+" "+r.serial
                    +" "+r.parent+" "+r.caster+" "+r.ability+" "+info(r.parent)+" "+info(r.caster));
            }
        } finally {changes.clear();}
    }
    void verifyComplete() throws java.io.IOException {
        if(!done||output.checkError())throw new IOException("Incomplete connection observation");
    }

    public static void main(String[] args)throws Exception {
        var audit=new ConnectionAudit();
        try(var src=new MappedFileSource(args[0])){new SimpleRunner(src).runWith(audit);}
        audit.verifyComplete();
    }
}
