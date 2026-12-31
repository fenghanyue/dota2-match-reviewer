package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;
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

/** Raw network observations for spells which create or move a unit. Read
 * entity lifetimes and landing gestures without pairing any combat logs. */
@UsesEntities @UsesStringTable("ModifierNames")
public final class BattleObjectAudit {
    java.io.PrintStream output = System.out;
    @Insert private StringTables tables;
    @Insert private Entities entities;
    private Entity rules;
    private int start=-1,initial;
    private boolean finished;
    private final Map<Integer,Entity> bodies=new LinkedHashMap<>();
    private final Map<Integer,String> alive=new LinkedHashMap<>();
    private record Event(String kind,int parent,int caster,int ability,int serial) {}
    private final Set<Event> seen=new HashSet<>();
    private final List<Event> signals=new ArrayList<>();

    @OnEntityCreated public void create(Entity e) {
        if(name(e).endsWith("GamerulesProxy"))rules=e;
        switch(name(e)) {
            case "CDOTA_Unit_Undying_Tombstone","CDOTA_Unit_Broodmother_Web","CDOTA_Unit_Elder_Titan_AncestralSpirit"
                -> bodies.put(e.getHandle(),e);
        }
    }
    @OnStringTableEntry("ActiveModifiers")
    public void modifier(StringTable table,int i,String label,skadistats.clarity.protobuf.ByteString data)throws Exception {
        if(finished||data==null||data.isEmpty())return;
        var entry=CDOTAModifierBuffTableEntry.parseFrom(data);
        if(entry.getEntryType()!=DOTA_MODIFIER_ENTRY_TYPE.DOTA_MODIFIER_ENTRY_TYPE_ACTIVE)return;
        int code=entry.getModifierClass();
        StringTable names=tables.forName("ModifierNames");
        if(names==null||code<0||!names.hasIndex(code))return;
        String kind=switch(names.getNameByIndex(code)){
            case "modifier_elder_titan_ancestral_spirit" -> "active";
            case "modifier_elder_titan_ancestral_spirit_hidden" -> "hidden";
            case "modifier_snapfire_firesnap_cookie_short_hop" -> "hop";
            case "modifier_snapfire_firesnap_cookie_landing_gesture" -> "land";
            default -> null;
        };
        if(kind==null)return;
        Event event=new Event(kind,entry.getParent(),entry.getCaster(),entry.getAbility(),entry.getSerialNum());
        if(seen.add(event))signals.add(event);
    }
    private String definition(Entity e) {
        if(e==null)return "-";
        int i=integer(n(e,"m_iUnitNameStringTableIndex"),-1);
        StringTable names=tables.forName("UnitNames");
        return names!=null&&i>=0&&names.hasIndex(i)?names.getNameByIndex(i):"-";
    }
    private void emit(int tick,int elapsed,Event s,Entity e,String type) {
        Float x=e==null?null:coord(e,"X"),y=e==null?null:coord(e,"Y");
        output.println(tick+" "+elapsed+" "+s.kind+" "+s.parent+" "+s.caster+" "+s.ability+" "+
            s.serial+" "+type+" "+(x==null?0:x)+" "+(y==null?0:y));
    }
    @UsesStringTable("UnitNames") @OnTickEnd public void observe(Context c,boolean synthetic) {
        try {
            if(finished||rules==null||real(n(rules,"m_pGameRules.m_flGameStartTime"),0)<=0)return;
            int total=integer(n(rules,"m_pGameRules.m_nTotalPausedTicks"),0),tick=c.getTick();
            if(start<0){start=tick;initial=total;}
            if(real(n(rules,"m_pGameRules.m_flGameEndTime"),0)>0){finished=true;return;}
            if(Boolean.TRUE.equals(p(rules,"m_pGameRules.m_bGamePaused")))return;
            int elapsed=(int)Math.round((tick-start-total+initial)*(double)c.getMillisPerTick());
            for(var it=bodies.values().iterator();it.hasNext();){
                Entity e=it.next();
                int h=e.getHandle();
                if(!e.isExistent()||integer(n(e,"m_iHealth"),1)<=0){
                    String key=alive.remove(h);
                    if(key!=null)emit(tick,elapsed,new Event("remove",h,0,0,0),null,key);
                    it.remove();
                }else if(!alive.containsKey(h)){
                    String key=definition(e);
                    if(key.equals("-"))continue;
                    int owner=integer(n(e,"m_hOwnerEntity"),0);
                    emit(tick,elapsed,new Event("spawn",h,owner,0,0),e,key);
                    alive.put(h,key);
                }
            }
            for(Event s:signals){
                Entity e=entities.getByHandle(s.parent);
                emit(tick,elapsed,s,e,definition(e));
            }
        }finally{signals.clear();}
    }
    void verifyComplete() throws java.io.IOException {
        if(!finished||output.checkError())throw new java.io.IOException("Incomplete DEM observation");
    }

    public static void main(String[] args)throws Exception{
        BattleObjectAudit audit=new BattleObjectAudit();
        try(var raw=new MappedFileSource(args[0])){new SimpleRunner(raw).runWith(audit);}
        audit.verifyComplete();
    }
}
