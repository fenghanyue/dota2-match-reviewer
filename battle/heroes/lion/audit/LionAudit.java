package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;
import java.io.IOException;
import java.util.*;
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
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;
import skadistats.clarity.wire.shared.demo.proto.DemoUserMessages.CUserMsg_ParticleManager;

/** Independently read Lion's linear projectiles, modifiers and Finger particles
 * directly from raw DEM messages without using BattleExport associations. */
@UsesResources @UsesEntities @UsesStringTable("ModifierNames")
public final class LionAudit {
    static void subscribe(BattleAuditRun session, String key) throws Exception {
        var audit = new LionAudit();
        audit.output = session.open(key);
        session.add(audit, audit::verifyComplete);
    }

    java.io.PrintStream output = System.out;
    @Insert private StringTables tables;
    @Insert private Entities entities;
    @Insert private Resources resources;
    private Entity rules;
    private int first=-1,base;
    private boolean done;
    private record Mod(String name,int serial,int parent,int caster,int ability,float duration,int stacks) {}
    private record ModEvent(Mod mod,String op) {}
    private record LineStart(int id,int source,float speed,float dist,float fowRadius,float x,float y) {}
    private static final class FingerPart {
        int id,binding,victim,chain;
        boolean emitted;
    }
    private final Map<Integer,Mod> active=new HashMap<>();
    private final List<ModEvent> modEvents=new ArrayList<>();
    private final List<LineStart> lineStarts=new ArrayList<>();
    private final List<Integer> lineEnds=new ArrayList<>();
    private final Map<Integer,FingerPart> fingerParts=new LinkedHashMap<>();
    private final Set<Integer> watchedLines=new HashSet<>();
    private static final Set<String> WATCHED_MODS=Set.of(
        "modifier_lion_impale",
        "modifier_lion_voodoo",
        "modifier_lion_mana_drain",
        "modifier_lion_mana_drain_immunity",
        "modifier_lion_finger_of_death",
        "modifier_lion_finger_of_death_delay",
        "modifier_lion_finger_punch",
        "modifier_lion_finger_of_death_kill_counter");

    @OnEntityCreated public void create(Entity e) {
        if (name(e).endsWith("GamerulesProxy")) rules=e;
    }
    private String resourceName(long h) {
        Resources.Entry entry=resources.getEntryForResourceHandle(h);
        if (entry==null || entry.getName()==null) return "";
        String file=entry.getName();
        file=file.substring(file.lastIndexOf('/')+1);
        int dot=file.indexOf('.');
        return dot<0 ? file : file.substring(0,dot);
    }
    @OnMessage(CDOTAUserMsg_CreateLinearProjectile.class)
    public void linear(CDOTAUserMsg_CreateLinearProjectile m) {
        if (done || !m.hasOrigin() || !m.hasVelocity()) return;
        String res=resourceName(m.getParticleIndex());
        if (!res.equals("lion_spell_impale") && !res.equals("lion_spell_impale_shard")) return;
        Entity src=m.getEntindex()>0 && m.getEntindex()<16384 ? entities.getByIndex(m.getEntindex()) : null;
        int sh=src==null ? 0 : src.getHandle();
        float speed=(float)Math.hypot(m.getVelocity().getX(),m.getVelocity().getY());
        watchedLines.add(m.getHandle());
        lineStarts.add(new LineStart(m.getHandle(),sh,speed,m.getDistance(),m.getFowRadius(),
            m.getOrigin().getX()+16384f,m.getOrigin().getY()+16384f));
    }
    @OnMessage(CDOTAUserMsg_DestroyLinearProjectile.class)
    public void linearEnd(CDOTAUserMsg_DestroyLinearProjectile m) {
        if (!done && watchedLines.remove(m.getHandle())) lineEnds.add(m.getHandle());
    }
    @OnMessage(CUserMsg_ParticleManager.class)
    public void particle(CUserMsg_ParticleManager m) {
        if (done) return;
        int id=m.getIndex();
        if (m.hasCreateParticle()) {
            String res=resourceName(m.getCreateParticle().getParticleNameIndex());
            if ("lion_spell_finger_of_death".equals(res)) {
                FingerPart p=new FingerPart();
                p.id=id;
                fingerParts.put(id,p);
            }
        }
        FingerPart p=fingerParts.get(id);
        if (p==null) return;
        if (m.hasUpdateParticleEnt()) {
            var cp=m.getUpdateParticleEnt();
            if (cp.getControlPoint()==0) p.binding=cp.getEntityHandle();
            if (cp.getControlPoint()==1) p.victim=cp.getEntityHandle();
            if (cp.getControlPoint()==3) p.chain=cp.getEntityHandle();
        }
    }
    @OnStringTableEntry("ActiveModifiers")
    public void sample(StringTable table,int i,String label,skadistats.clarity.protobuf.ByteString data) throws IOException {
        if (done) return;
        var x=data!=null && !data.isEmpty() ? CDOTAModifierBuffTableEntry.parseFrom(data) : null;
        Mod old=active.get(i);
        boolean live=x!=null && x.getEntryType()==DOTA_MODIFIER_ENTRY_TYPE.DOTA_MODIFIER_ENTRY_TYPE_ACTIVE;
        if (old!=null && live && x.getSerialNum()==old.serial && x.getParent()==old.parent) {
            if (x.getStackCount()!=old.stacks && "modifier_lion_finger_of_death_kill_counter".equals(old.name)) {
                Mod next=new Mod(old.name,old.serial,old.parent,old.caster,old.ability,old.duration,x.getStackCount());
                active.put(i,next);
                modEvents.add(new ModEvent(next,"stack"));
            }
            return;
        }
        if (old!=null) {modEvents.add(new ModEvent(old,"end"));active.remove(i);}
        if (!live) return;
        StringTable names=tables.forName("ModifierNames");
        int id=x.getModifierClass();
        if (names==null || id<0 || !names.hasIndex(id)) return;
        String name=names.getNameByIndex(id);
        if (name==null || !WATCHED_MODS.contains(name)) return;
        var mod=new Mod(name,x.getSerialNum(),x.getParent(),x.getCaster(),x.getAbility(),x.getDuration(),x.getStackCount());
        active.put(i,mod);
        modEvents.add(new ModEvent(mod,"start"));
    }
    private String unitInfo(int id) {
        Entity e=id<=0 || id>=16777215 ? null : entities.getByHandle(id);
        if (e==null) return "- 0 0";
        int i=integer(n(e,"m_iUnitNameStringTableIndex"),-1);
        var names=tables.forName("UnitNames");
        String k=names!=null && i>=0 && names.hasIndex(i) ? names.getNameByIndex(i) : "-";
        Float x=coord(e,"X"),y=coord(e,"Y");
        return k+" "+(x==null?0:Math.round(x))+" "+(y==null?0:Math.round(y));
    }
    @UsesStringTable("UnitNames") @OnTickEnd public void tick(Context c,boolean synthetic) {
        try {
            if (done || rules==null || real(n(rules,"m_pGameRules.m_flGameStartTime"),0)<=0) return;
            int total=integer(n(rules,"m_pGameRules.m_nTotalPausedTicks"),0),tick=c.getTick();
            if (first<0) {first=tick;base=total;}
            if (real(n(rules,"m_pGameRules.m_flGameEndTime"),0)>0) done=true;
            int ms=(int)Math.round((tick-first-total+base)*(double)c.getMillisPerTick());
            for (var l:lineStarts)
                output.printf(Locale.ROOT,"IMPALE %d %d start %d %d %.1f %.1f %.1f %.1f %.1f%n",
                    tick,ms,l.id,l.source,l.speed,l.dist,l.fowRadius,l.x,l.y);
            for (int id:lineEnds)
                output.println("IMPALE "+tick+" "+ms+" end "+id);
            for (var it=fingerParts.values().iterator();it.hasNext();) {
                FingerPart p=it.next();
                if (!p.emitted && p.binding>0 && p.victim>0 && p.chain>0) {
                    output.println("FINGER_PART "+tick+" "+ms+" "+p.id+" "+p.binding+" "+p.victim+" "+p.chain
                        +" "+unitInfo(p.binding)+" "+unitInfo(p.victim)+" "+unitInfo(p.chain));
                    p.emitted=true;
                }
                it.remove();
            }
            for (var ev:modEvents) {
                Mod r=ev.mod;
                output.printf(Locale.ROOT,"MOD %d %d %s %s %d %d %d %d %.3f %d %s %s%n",
                    tick,ms,ev.op,r.name,r.serial,r.parent,r.caster,r.ability,r.duration,r.stacks,
                    unitInfo(r.parent),unitInfo(r.caster));
            }
        } finally {
            lineStarts.clear();lineEnds.clear();modEvents.clear();
        }
    }
    void verifyComplete() throws java.io.IOException {
        if (!done || output.checkError()) throw new IOException("Incomplete Lion observation");
    }

    public static void main(String[] args) throws Exception {
        var audit=new LionAudit();
        try (var src=new MappedFileSource(args[0])) {new SimpleRunner(src).runWith(audit);}
        audit.verifyComplete();
    }
}
