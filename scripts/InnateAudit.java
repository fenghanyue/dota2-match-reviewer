package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;
import java.io.*;
import java.util.*;
import skadistats.clarity.Clarity;
import skadistats.clarity.event.Insert;
import skadistats.clarity.event.Order;
import skadistats.clarity.model.Entity;
import skadistats.clarity.model.StringTable;
import skadistats.clarity.processor.reader.OnTickEnd;
import skadistats.clarity.processor.runner.*;
import skadistats.clarity.processor.stringtables.*;
import skadistats.clarity.source.MappedFileSource;
import skadistats.clarity.wire.dota.common.proto.DOTAModifiers.CDOTAModifierBuffTableEntry;
import skadistats.clarity.wire.dota.common.proto.DOTAModifiers.DOTA_MODIFIER_ENTRY_TYPE;

// Independent raw-data check. Only the selected hero's own ability array
// establishes ownership. A modifier also needs that exact ability handle.
public final class InnateAudit {
    @Insert private StringTables tables;
    private final ReplayExport game;
    private final Map<String,String> wanted;
    private final Map<String,Row> rows=new TreeMap<>();
    private final Map<Integer,CDOTAModifierBuffTableEntry> pending=new TreeMap<>();
    private final Map<Integer,Row> equipped=new HashMap<>();
    private int last=-1;
    private static final class Row {
        final Set<Integer> handles=new TreeSet<>(),serials=new TreeSet<>();
        final Set<String> states=new TreeSet<>();
        final Map<String,Integer> stacks=new HashMap<>();
        String example="—";
        int slot,index;
        int first=-1,level=-1,hidden=-1,unit=-1,linked=-1,changes=0,changed=-1,peak=0;
    }
    InnateAudit(ReplayExport game,Map<String,String> wanted) {
        this.game=game;
        this.wanted=wanted;
    }
    @OnStringTableClear public void clear() {
        pending.clear();
        equipped.clear();
        last=-1;
    }
    @OnStringTableEntry("ActiveModifiers")
    public void updated(StringTable table,int slot,String k,skadistats.clarity.protobuf.ByteString raw)throws IOException{
        pending.remove(slot);
        if(raw==null||raw.isEmpty())return;
        var e=CDOTAModifierBuffTableEntry.parseFrom(raw);
        if(e.getEntryType()==DOTA_MODIFIER_ENTRY_TYPE.DOTA_MODIFIER_ENTRY_TYPE_ACTIVE&&e.hasAbility())
            pending.put(slot,e);
    }
    @Order(2) @OnTickEnd public void tick(Context ctx,boolean synthetic) {
        if(!game.clock.active||synthetic)return;
        int t=ctx.getTick(),ms=(int)Math.round(1000*game.clock.estimatedClock);
        if(last==-1||t-last>=30){
            last=t;
            equipped.clear();
            for(int i=0;i<10;i++){
                Entity hero=game.roster.heroes[i];
                if(hero==null||game.roster.heroNames[i]==null)continue;
                for(int j=0;j<32;j++){
                    Entity a=game.raw.reference(hero,"m_vecAbilities."+SHORT[j]);
                    if(a==null)continue;
                    String key=game.raw.entityKey(a,"ability");
                    if(key==null||!game.roster.heroNames[i].equals(wanted.get(key)))continue;
                    var r=rows.computeIfAbsent(key,x->new Row());
                    if(r.first<0)r.first=ms;
                    r.level=Math.max(r.level,integer(n(a,"m_iLevel"),-1));
                    var h=p(a,"m_bHidden");
                    r.hidden=Math.max(r.hidden,h instanceof Boolean?((Boolean)h?1:0):-1);
                    r.unit=hero.getHandle();
                    r.slot=i;r.index=j;
                    r.handles.add(a.getHandle());
                    equipped.put(a.getHandle(),r);
                }
            }
        }
        if(pending.isEmpty())return;
        StringTable names=tables.forName("ModifierNames");
        for(var e:pending.values()){
            Row r=equipped.get(e.getAbility());
            if(r==null||e.getCaster()!=r.unit||e.getParent()!=r.unit||!e.hasSerialNum())continue;
            Entity hero=game.roster.heroes[r.slot];
            if(hero==null||hero.getHandle()!=r.unit||
                    integer(n(hero,"m_vecAbilities."+SHORT[r.index]),-1)!=e.getAbility())continue;
            int ix=e.getModifierClass();
            if(names==null||!names.hasIndex(ix))continue;
            String name=names.getNameByIndex(ix);
            if(name==null||!name.matches("modifier_[a-zA-Z0-9_]+"))continue;
            if(r.linked<0)r.linked=ms;
            r.states.add(name);
            r.serials.add(e.getSerialNum());
            int count=e.getStackCount();
            String instance=e.getAbility()+":"+e.getSerialNum()+":"+name;
            Integer prev=r.stacks.put(instance,count);
            if(prev!=null&&prev!=count){
                r.changes++;
                if(r.changed<0){
                    r.changed=ms;
                    r.example=name+"#"+e.getSerialNum()+" "+prev+"→"+count;
                }
            }
            r.peak=Math.max(r.peak,count);
        }
        pending.clear();
    }
    private void report(){
        // Record even absent definitions in every match with the owner.
        var roster=Arrays.asList(game.roster.heroNames);
        for(var k:wanted.keySet())if(roster.contains(wanted.get(k)))rows.putIfAbsent(k,new Row());
        for(var entry:rows.entrySet()){
            var r=entry.getValue();
            System.out.println(String.join("\t",game.id,entry.getKey(),wanted.get(entry.getKey()),""+r.first,""+r.unit,
                r.handles.toString(),""+r.level,""+r.hidden,""+r.linked,String.join("|",r.states),""+r.serials.size(),
                ""+r.changes,""+r.changed,""+r.peak,r.example));
        }
    }
    public static void main(String[] args)throws Exception{
        Map<String,String> wanted=new HashMap<>();
        for(int i=1;i<args.length;i++){
            String[] pair=args[i].split("=");
            wanted.put(pair[0],pair[1]);
        }
        ReplayExport game;
        try(var s=new MappedFileSource(args[0])){
            var f=Clarity.infoForSource(s).getGameInfo().getDota();
            game=new ReplayExport(Long.toUnsignedString(f.getMatchId()),f.getGameWinner(),f.getGameMode(),
                Writer.nullWriter(),(a,b,c)->{},0);
        }
        var audit=new InnateAudit(game,wanted);
        try(var s=new MappedFileSource(args[0])){new SimpleRunner(s).runWith(game,audit);}
        if(game.clock.endTick<0)throw new IOException("Incomplete replay");
        audit.report();
    }
}
