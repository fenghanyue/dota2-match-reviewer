package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;
import java.io.IOException;
import java.util.*;
import java.util.regex.Pattern;
import skadistats.clarity.event.Insert;
import skadistats.clarity.model.*;
import skadistats.clarity.processor.entities.*;
import skadistats.clarity.processor.reader.OnMessage;
import skadistats.clarity.processor.reader.OnTickEnd;
import skadistats.clarity.processor.resources.Resources;
import skadistats.clarity.processor.resources.UsesResources;
import skadistats.clarity.processor.runner.*;
import skadistats.clarity.processor.stringtables.*;
import skadistats.clarity.source.MappedFileSource;
import skadistats.clarity.wire.dota.common.proto.DOTAModifiers.CDOTAModifierBuffTableEntry;
import skadistats.clarity.wire.dota.common.proto.DOTAModifiers.DOTA_MODIFIER_ENTRY_TYPE;
import skadistats.clarity.wire.shared.demo.proto.DemoUserMessages.CUserMsg_ParticleManager;

/** Observe every immunity effect and, separately, sample all Linken cooldowns every tick.
 * In particular Roshan uses the same particle. Never read the exported battle records here. */
@UsesResources @UsesEntities @UsesStringTable("ModifierNames")
public final class SphereAudit {
    static void subscribe(BattleAuditRun session, String key) throws Exception {
        var audit = new SphereAudit();
        audit.output = session.open(key);
        session.add(audit, audit::verifyComplete);
    }

    java.io.PrintStream output = System.out;
    private static final Pattern EFFECT=Pattern.compile("(.*/)?immunity_sphere(\\..*)?");
    @Insert private StringTables tables;
    @Insert private Entities entities;
    @Insert private Resources resources;
    private Entity rules,players;
    private int first=-1,base;
    private boolean done;
    private final Map<Entity,Float> items=new LinkedHashMap<>();
    private final Map<Integer,Integer> effects=new LinkedHashMap<>();
    private final Map<Integer,CDOTAModifierBuffTableEntry> buffs=new HashMap<>();

    @OnEntityCreated public void create(Entity e) {
        String type=name(e);
        if (type.endsWith("GamerulesProxy")) rules=e;
        if (type.equals("CDOTA_PlayerResource")) players=e;
        if (type.equals("CDOTA_Item_Sphere")) items.put(e,-1f);
    }
    @OnEntityDeleted(classPattern="CDOTA_Item_Sphere") public void remove(Entity e) {items.remove(e);}
    @OnMessage(CUserMsg_ParticleManager.class)
    public void effect(CUserMsg_ParticleManager m) {
        if (done||!m.hasCreateParticle()) return;
        var info=m.getCreateParticle();
        var r=resources.getEntryForResourceHandle(info.getParticleNameIndex());
        if (r!=null&&r.getName()!=null&&EFFECT.matcher(r.getName()).matches())
            effects.put(m.getIndex(),info.getEntityHandle());
    }
    @OnStringTableEntry("ActiveModifiers")
    public void modifier(StringTable table,int index,String label,skadistats.clarity.protobuf.ByteString bytes)throws IOException {
        buffs.remove(index);
        if (done||bytes==null||bytes.isEmpty()) return;
        var state=CDOTAModifierBuffTableEntry.parseFrom(bytes);
        if (state.getEntryType()!=DOTA_MODIFIER_ENTRY_TYPE.DOTA_MODIFIER_ENTRY_TYPE_ACTIVE) return;
        var names=tables.forName("ModifierNames");
        int i=state.getModifierClass();
        if (names!=null&&i>=0&&names.hasIndex(i)&&"modifier_item_sphere".equals(names.getNameByIndex(i)))
            buffs.put(index,state);
    }
    private int hero(int i) {
        return integer(n(players,"m_vecPlayerTeamData."+SHORT[i]+".m_hSelectedHero"),-1);
    }
    private Entity lookup(int handle) {
        return handle>0&&handle<16777215?entities.getByHandle(handle):null;
    }
    private int status(int owner,int item) {
        for (var b:buffs.values()) if (b.getAbility()==item&&b.getParent()==owner&&b.getCaster()==owner)
            return b.getSerialNum();
        return 0;
    }
    @UsesStringTable("UnitNames") @OnTickEnd
    public void tick(Context c,boolean synthetic) {
        try {
            if (done||rules==null||real(n(rules,"m_pGameRules.m_flGameStartTime"),0)<=0) return;
            int total=integer(n(rules,"m_pGameRules.m_nTotalPausedTicks"),0),tick=c.getTick();
            if (first<0) {first=tick;base=total;}
            if (real(n(rules,"m_pGameRules.m_flGameEndTime"),0)>0) done=true;
            int ms=(int)Math.round((tick-first-total+base)*(double)c.getMillisPerTick());
            for (var fx:effects.entrySet()) {
                int owner=fx.getValue(),slot=-1;
                Entity e=lookup(owner);
                for (int j=0;j<10;j++) if (hero(j)==owner) slot=j;
                var table=tables.forName("UnitNames");
                int i=integer(n(e,"m_iUnitNameStringTableIndex"),-1);
                String unit=table!=null&&i>=0&&table.hasIndex(i)?table.getNameByIndex(i):"-";
                output.println(tick+" "+ms+" fx "+fx.getKey()+" "+owner+" "+slot+" "+unit);
            }
            for (var entry:items.entrySet()) {
                Entity item=entry.getKey();
                float cd=real(n(item,"m_fCooldown"),-1);
                float previous=entry.setValue(cd);
                if (!(previous<=0&&cd>0)) continue;
                int id=item.getHandle(),owner=-1,slot=-1,cell=-1;
                for (int j=0;j<10;j++) {
                    int h=hero(j);
                    Entity e=lookup(h);
                    if (e==null) continue;
                    for (int i=0;i<9;i++) if (integer(n(e,"m_hItems."+SHORT[i]),-1)==id) {
                        owner=h;slot=j;cell=i;
                    }
                }
                output.println(tick+" "+ms+" cd "+id+" "+owner+" "+slot+" "+cell+" "
                    +previous+" "+cd+" "+status(owner,id));
            }
        } finally {effects.clear();}
    }
    void verifyComplete() throws java.io.IOException {
        if (!done||output.checkError()) throw new IOException("Incomplete spell block observation");
    }

    public static void main(String[] args)throws Exception {
        var audit=new SphereAudit();
        try (var src=new MappedFileSource(args[0])) {new SimpleRunner(src).runWith(audit);}
        audit.verifyComplete();
    }
}
