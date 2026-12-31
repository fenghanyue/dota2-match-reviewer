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
import skadistats.clarity.wire.shared.demo.proto.DemoUserMessages.CUserMsg_ParticleManager;

/** Independently read Pudge's Meat Hook particles and hook/dismember modifiers
 * directly from raw DEM messages without using BattleExport associations. */
@UsesResources @UsesEntities @UsesStringTable("ModifierNames")
public final class PudgeAudit {
    static void subscribe(BattleAuditRun session, String key) throws Exception {
        var audit = new PudgeAudit();
        audit.output = session.open(key);
        session.add(audit);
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
    private static final class HookPart {
        final int id;
        int caster,victim;
        float ox,oy,ex,ey,cx,cy,ax,ay,speed,maxDist,width;
        boolean hasOrigin,hasMaxEnd,hasCatch,hasAnchor,caught,turned,ended;
        boolean emittedLaunch,emittedTurn;
        HookPart(int id,int caster) {this.id=id;this.caster=caster;}
    }
    private final Map<Integer,Mod> active=new HashMap<>();
    private final List<ModEvent> modEvents=new ArrayList<>();
    private final Map<Integer,HookPart> hooks=new LinkedHashMap<>();
    private static final Set<String> WATCHED_MODS=Set.of(
        "modifier_pudge_meat_hook",
        "modifier_pudge_dismember",
        "modifier_pudge_dismember_pull");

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
    @OnMessage(CUserMsg_ParticleManager.class)
    public void particle(CUserMsg_ParticleManager m) {
        if (done) return;
        int id=m.getIndex();
        if (m.hasCreateParticle()) {
            var cr=m.getCreateParticle();
            String res=resourceName(cr.getParticleNameIndex());
            if ("pudge_meathook".equals(res)) {
                int owner=cr.getEntityHandle(),source=cr.getEntityHandleForModifiers();
                int caster=source>0 && source<16777215 ? source : owner;
                hooks.put(id,new HookPart(id,caster));
                return;
            }
        }
        HookPart h=hooks.get(id);
        if (h==null) return;
        if (m.hasDestroyParticle()) {h.ended=true;return;}
        if (m.hasUpdateParticleEnt()) {
            var cp=m.getUpdateParticleEnt();
            int i=cp.getControlPoint();
            if (i==0 && !h.hasOrigin) {
                if (cp.getEntityHandle()>0 && cp.getEntityHandle()<16777215) h.caster=cp.getEntityHandle();
                if (cp.hasFallbackPosition()) {
                    h.ox=cp.getFallbackPosition().getX()+16384f;
                    h.oy=cp.getFallbackPosition().getY()+16384f;
                    h.hasOrigin=true;
                }
            } else if (i==1 && !h.turned) {
                h.turned=true;
                h.victim=cp.getEntityHandle();
                if (cp.hasFallbackPosition()) {
                    h.cx=cp.getFallbackPosition().getX()+16384f;
                    h.cy=cp.getFallbackPosition().getY()+16384f;
                    h.hasCatch=true;
                }
            }
        } else if (m.hasUpdateParticleTransform() && m.getUpdateParticleTransform().hasPosition()) {
            var cp=m.getUpdateParticleTransform();
            var v=cp.getPosition();
            int i=cp.getControlPoint();
            if (i==0 && h.turned) {
                h.ax=v.getX()+16384f;h.ay=v.getY()+16384f;h.hasAnchor=true;
            } else if (i==1 && !h.turned) {
                h.ex=v.getX()+16384f;h.ey=v.getY()+16384f;h.hasMaxEnd=true;
            } else if (i==2) {
                h.speed=v.getX();h.maxDist=v.getY();h.width=v.getZ();
            } else if (i==5 && v.getX()>=0.5f) {
                h.caught=true;
            }
        }
    }
    @OnStringTableEntry("ActiveModifiers")
    public void sample(StringTable table,int i,String label,skadistats.clarity.protobuf.ByteString data) throws IOException {
        if (done) return;
        var x=data!=null && !data.isEmpty() ? CDOTAModifierBuffTableEntry.parseFrom(data) : null;
        Mod old=active.get(i);
        boolean live=x!=null && x.getEntryType()==DOTA_MODIFIER_ENTRY_TYPE.DOTA_MODIFIER_ENTRY_TYPE_ACTIVE;
        if (old!=null && live && x.getSerialNum()==old.serial && x.getParent()==old.parent) return;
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
        String cls=name(e);
        if ("CDOTA_Item_Rune".equals(cls)) {
            Float x=coord(e,"X"),y=coord(e,"Y");
            return "dota_item_rune "+(x==null?0:Math.round(x))+" "+(y==null?0:Math.round(y));
        }
        int i=integer(n(e,"m_iUnitNameStringTableIndex"),-1);
        var names=tables.forName("UnitNames");
        String k=names!=null && i>=0 && names.hasIndex(i) ? names.getNameByIndex(i) : cls;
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
            for (var it=hooks.values().iterator();it.hasNext();) {
                HookPart h=it.next();
                if (!h.emittedLaunch && h.hasMaxEnd) {
                    if (!h.hasOrigin) {
                        Entity ce=h.caster>0 && h.caster<16777215 ? entities.getByHandle(h.caster) : null;
                        Float x=ce==null?null:coord(ce,"X"),y=ce==null?null:coord(ce,"Y");
                        if (x!=null && y!=null) {h.ox=x;h.oy=y;h.hasOrigin=true;}
                    }
                    if (h.hasOrigin) {
                        output.printf(Locale.ROOT,"HOOK %d %d launch %d %d %.1f %.1f %.1f %.1f %.1f %.1f %.1f%n",
                            tick,ms,h.id,h.caster,h.ox,h.oy,h.ex,h.ey,h.speed,h.maxDist,h.width);
                        h.emittedLaunch=true;
                    }
                }
                if (h.turned && !h.emittedTurn) {
                    if (!h.hasCatch && h.caught && h.victim>0 && h.victim<16777215) {
                        Entity ve=entities.getByHandle(h.victim);
                        Float x=ve==null?null:coord(ve,"X"),y=ve==null?null:coord(ve,"Y");
                        if (x!=null && y!=null) {h.cx=x;h.cy=y;h.hasCatch=true;}
                    }
                    output.printf(Locale.ROOT,"HOOK %d %d turn %d %d %d %.1f %.1f %s%n",
                        tick,ms,h.id,h.caught?1:0,h.victim,h.hasCatch?h.cx:h.ex,h.hasCatch?h.cy:h.ey,
                        h.caught?unitInfo(h.victim):"- 0 0");
                    h.emittedTurn=true;
                }
                if (h.ended) {
                    output.printf(Locale.ROOT,"HOOK %d %d end %d %d %.1f %.1f%n",
                        tick,ms,h.id,h.hasAnchor?1:0,h.ax,h.ay);
                    it.remove();
                }
            }
            for (var ev:modEvents) {
                Mod r=ev.mod;
                output.printf(Locale.ROOT,"MOD %d %d %s %s %d %d %d %d %.3f %d %s %s%n",
                    tick,ms,ev.op,r.name,r.serial,r.parent,r.caster,r.ability,r.duration,r.stacks,
                    unitInfo(r.parent),unitInfo(r.caster));
            }
            modEvents.clear();
        } catch (Exception e) {throw new RuntimeException(e);}
    }
    public static void main(String[] args) throws Exception {
        try (var src=new MappedFileSource(args[0])) {
            new SimpleRunner(src).runWith(new PudgeAudit());
        }
    }
}
