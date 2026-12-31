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

/** Read the primary Invoker's six ability slots and live orb serials at
 * packet boundaries. Independent of the combat log and spell recipes. */
@UsesEntities @UsesStringTable("ModifierNames")
public final class InvokerAudit {
    static void subscribe(BattleAuditRun session, String key) throws Exception {
        var audit = new InvokerAudit();
        audit.output = session.open(key);
        session.add(audit);
    }

    java.io.PrintStream output = System.out;
    @Insert private StringTables tables;
    @Insert private Entities entities;
    private Entity rules,resource;
    private record Orb(int hero,int serial,int ability,String kind) {}
    private final Map<Integer,Orb> active=new HashMap<>();
    private int hero=-1;
    private String last;
    private boolean done;

    @OnEntityCreated public void created(Entity e) {
        if(name(e).endsWith("GamerulesProxy"))rules=e;
        if(name(e).equals("CDOTA_PlayerResource"))resource=e;
    }
    @OnStringTableClear public void clear() {
        active.clear();
        last=null;
        hero=-1;
    }
    @OnStringTableEntry("ActiveModifiers")
    public void update(StringTable t,int index,String key,skadistats.clarity.protobuf.ByteString raw)throws IOException {
        active.remove(index);
        if(done||raw==null||raw.isEmpty())return;
        var m=CDOTAModifierBuffTableEntry.parseFrom(raw);
        if(m.getEntryType()!=DOTA_MODIFIER_ENTRY_TYPE.DOTA_MODIFIER_ENTRY_TYPE_ACTIVE||m.getParent()!=m.getCaster())return;
        var table=tables.forName("ModifierNames");
        if(table==null||!table.hasIndex(m.getModifierClass()))return;
        String kind=table.getNameByIndex(m.getModifierClass());
        if("modifier_invoker_quas_instance".equals(kind)||"modifier_invoker_wex_instance".equals(kind)||
           "modifier_invoker_exort_instance".equals(kind))
            active.put(index,new Orb(m.getParent(),m.getSerialNum(),m.getAbility(),kind));
    }
    private Entity entity(int handle) {
        return handle>0&&handle<16777215?entities.getByHandle(handle):null;
    }
    private String skill(int handle) {
        Entity e=entity(handle);
        if(e==null||!e.isExistent())return "-";
        int index=integer(n(e,"m_pEntity.m_nameStringTableIndex"),-1);
        var table=tables.forName("EntityNames");
        return handle+":"+(index>=0&&table.hasIndex(index)?table.getNameByIndex(index):name(e));
    }
    @UsesStringTable("EntityNames") @OnTickEnd public void tick(Context c,boolean synthetic) {
        if(done||synthetic||resource==null||rules==null||real(n(rules,"m_pGameRules.m_flGameStartTime"),0)<=0)return;
        if(hero<0)for(int i=0;i<10;i++){
            int h=integer(n(resource,"m_vecPlayerTeamData."+SHORT[i]+".m_hSelectedHero"),-1);
            Entity e=entity(h);
            if(e!=null&&name(e).equals("CDOTA_Unit_Hero_Invoker")){hero=h;break;}
        }
        Entity owner=entity(hero);
        if(owner==null)return;
        StringBuilder line=new StringBuilder().append(hero);
        for(int j=0;j<6;j++)line.append(' ').append(skill(integer(n(owner,"m_vecAbilities."+SHORT[j]),-1)));
        Map<Integer,Orb> ordered=new TreeMap<>();
        for(Orb m:active.values())if(m.hero==hero)ordered.put(m.serial,m);
        for(Orb m:ordered.values())line.append(' ').append(m.serial).append(':').append(m.ability).append(':').append(m.kind);
        String state=line.toString();
        done=real(n(rules,"m_pGameRules.m_flGameEndTime"),0)>0;
        if(done||!state.equals(last))output.println(c.getTick()+" "+state);
        last=state;
    }
    public static void main(String[] args)throws Exception {
        try(var file=new MappedFileSource(args[0])){
            new SimpleRunner(file).runWith(new InvokerAudit());
        }
    }
}
