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

/** Observe the server's modifier serials and ability switches directly.
 * Neither the combat log nor the player's pairing decisions are inputs. */
@UsesEntities @UsesStringTable("ModifierNames")
public final class AuraAudit {
    static void subscribe(BattleAuditRun session, String key) throws Exception {
        var audit = new AuraAudit();
        audit.output = session.open(key);
        audit.includeControls(session.open("item-controls"));
        session.add(audit, audit::verifyComplete);
    }

    java.io.PrintStream output = System.out;
    @Insert private StringTables tables;
    private Entity rules,resource;
    private int first=-1,base;
    private boolean done;
    private boolean itemControls;
    // The CLI still supports either feed separately. A second observer can
    // subscribe to the same raw events with its own live-serial table.
    private AuraAudit controls;
    void includeControls(java.io.PrintStream stream) {
        controls = new AuraAudit();
        controls.itemControls = true;
        controls.output = stream;
    }
    private static final Set<String> CONTROLS=BattleAuditRegistry.CONTROLS;
    private record Status(String name,int serial,int parent,int caster,int ability,int aura) {}
    private record Change(Status state,boolean added) {}
    private final Map<Integer,Status> live=new HashMap<>();
    private final Map<Integer,Integer> heroes=new HashMap<>();
    private final List<Change> changes=new ArrayList<>();
    private final Set<Integer> enabled=new HashSet<>();

    @OnEntityCreated public void create(Entity e) {
        if (controls != null) controls.create(e);
        if(name(e).endsWith("GamerulesProxy"))rules=e;
        if(name(e).equals("CDOTA_PlayerResource"))resource=e;
    }
    @OnEntityUpdated(classPattern=".*(Ability|Item).*")
    public void update(Context ctx,Entity e,FieldPath[] paths,int count) {
        if(itemControls||done||first<0)return;
        for(int i=0;i<count;i++)if("m_bToggleState".equals(e.getNameForFieldPath(paths[i]))){
            boolean on=Boolean.TRUE.equals(e.getPropertyForFieldPath(paths[i]));
            if(on)enabled.add(e.getHandle());else enabled.remove(e.getHandle());
            output.println(ctx.getTick()+" "+(on?"on":"off")+" "+e.getHandle());
        }
    }
    @OnEntityDeleted public void deleted(Context ctx,Entity e) {
        if(!done&&enabled.remove(e.getHandle()))output.println(ctx.getTick()+" lost "+e.getHandle());
    }
    @OnStringTableClear public void clear() {
        if (controls != null) controls.clear();
        live.clear();heroes.clear();changes.clear();enabled.clear();
    }
    @OnStringTableEntry("ActiveModifiers")
    public void sample(StringTable table,int i,String label,skadistats.clarity.protobuf.ByteString data)throws IOException {
        if (controls != null) { controls.tables = tables; controls.sample(table, i, label, data); }
        if(done)return;
        var x=data==null||data.isEmpty()?null:CDOTAModifierBuffTableEntry.parseFrom(data);
        Status old=live.get(i);
        boolean present=x!=null&&x.getEntryType()==DOTA_MODIFIER_ENTRY_TYPE.DOTA_MODIFIER_ENTRY_TYPE_ACTIVE;
        if(old!=null&&present&&x.getSerialNum()==old.serial&&x.getParent()==old.parent)return;
        if(old!=null){changes.add(new Change(old,false));live.remove(i);}
        if(!present||!itemControls&&!x.getAura()&&x.getCaster()!=x.getParent())return;
        StringTable names=tables.forName("ModifierNames");
        int id=x.getModifierClass();
        if(names==null||id<0||!names.hasIndex(id))return;
        String key=names.getNameByIndex(id);
        if(key==null||itemControls&&!CONTROLS.contains(key))return;
        var s=new Status(key,x.getSerialNum(),x.getParent(),x.getCaster(),x.getAbility(),
            x.getAura()?x.getAuraOwner():0);
        live.put(i,s);
        changes.add(new Change(s,true));
    }
    @OnTickEnd public void tick(Context c,boolean synthetic) {
        if (controls != null) controls.tick(c, synthetic);
        try {
            if(done||resource==null||rules==null||real(n(rules,"m_pGameRules.m_flGameStartTime"),0)<=0)return;
            int total=integer(n(rules,"m_pGameRules.m_nTotalPausedTicks"),0),tick=c.getTick();
            if(first<0){
                first=tick;base=total;
                // A self modifier can have been switched on before the horn.
                // Sample the current table, including any changes at time 0.
                Set<Integer> added=new HashSet<>();
                for(var change:changes)if(change.added)added.add(change.state.serial);
                for(Status r:live.values())if(r.caster==r.parent&&!added.contains(r.serial))
                    changes.add(new Change(r,true));
            }
            if(real(n(rules,"m_pGameRules.m_flGameEndTime"),0)>0)done=true;
            if(changes.isEmpty())return;
            int ms=(int)Math.round((tick-first-total+base)*(double)c.getMillisPerTick());
            heroes.clear();
            for(int j=0;j<10;j++){
                int h=integer(n(resource,"m_vecPlayerTeamData."+SHORT[j]+".m_hSelectedHero"),-1);
                if(h>0&&h<16777215)heroes.put(h,j);
            }
            for(var change:changes){
                var r=change.state;
                // Keep non-roster targets in the item audit. A double can
                // share a hero's combat-log name but has a different handle.
                int j=heroes.getOrDefault(r.parent,-1);
                if(j<0&&!itemControls)continue;
                output.println(tick+" "+(change.added?"+":"-")+" "+ms+" "+j+" "+r.name+" "+r.serial+
                    " "+r.parent+" "+r.caster+" "+r.ability+" "+r.aura);
            }
        } finally {changes.clear();}
    }
    void verifyComplete() throws java.io.IOException {
        if (controls != null) controls.verifyComplete();
        if(!done||output.checkError())throw new IOException("Incomplete aura observation");
    }

    public static void main(String[] args)throws Exception {
        var audit=new AuraAudit();
        audit.itemControls=args.length==2&&args[1].equals("--item-controls");
        try(var file=new MappedFileSource(args[0])){new SimpleRunner(file).runWith(audit);}
        audit.verifyComplete();
    }
}
