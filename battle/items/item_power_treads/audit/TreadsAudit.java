package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;
import java.io.*;
import java.util.*;
import skadistats.clarity.event.Order;
import skadistats.clarity.model.*;
import skadistats.clarity.processor.entities.*;
import skadistats.clarity.processor.gameevents.OnCombatLogEntry;
import skadistats.clarity.processor.reader.OnTickEnd;
import skadistats.clarity.processor.runner.*;
import skadistats.clarity.source.MappedFileSource;

/**
 * Measure Power Treads at packet resolution. Keep the two actual item states
 * on either side of the combat log, even when several uses share one packet.
 * This observer never reads the export, the animation or the half-second frames.
 */
@UsesEntities
public final class TreadsAudit {
    static void subscribe(BattleAuditRun session, String key) throws Exception {
        var writer = new PrintWriter(session.open(key));
        session.add(new TreadsAudit(writer), () -> {
            if (writer.checkError()) throw new IOException("Writing " + key + " observations failed");
        });
    }

    private static final String HERO="CDOTA_Unit_Hero_.*|CDOTA_Unit_SpiritBear",ITEM="CDOTA_Item_PowerTreads";
    private final PrintWriter out;
    TreadsAudit(PrintWriter out) {this.out=out;}

    private record Stats(int hp,float mana,int level,float str,float agi,float intelligence) {}
    private final Map<Entity,Stats> heroes=new LinkedHashMap<>();
    private final Map<Integer,Integer> treads=new LinkedHashMap<>();
    private final Map<Integer,Entity> changed=new LinkedHashMap<>();
    private final Map<DTClass,Set<FieldPath>> paths=new IdentityHashMap<>();
    private final Set<Entity> dirty=new LinkedHashSet<>();
    private boolean used;
    private static int num(Entity e,String k) {return integer(n(e,k),-1);}
    private static Stats stats(Entity e) {
        return new Stats(num(e,"m_iMaxHealth"),real(n(e,"m_flMaxMana"),-1),num(e,"m_iCurrentLevel"),
            real(n(e,"m_flStrength"),Float.NaN),real(n(e,"m_flAgility"),Float.NaN),
            real(n(e,"m_flIntellect"),Float.NaN));
    }
    @OnEntityCreated(classPattern=HERO) public void hero(Entity e) {
        heroes.put(e,null);dirty.add(e);
    }
    @OnEntityUpdated(classPattern=HERO) public void update(Entity e,FieldPath[] fields,int count) {
        Set<FieldPath> relevant=paths.computeIfAbsent(e.getDtClass(),type->
            new HashSet<>(Arrays.asList(e.getFieldPathForName("m_iMaxHealth"),
                e.getFieldPathForName("m_flMaxMana"),e.getFieldPathForName("m_iCurrentLevel"),
                e.getFieldPathForName("m_flStrength"),e.getFieldPathForName("m_flAgility"),
                e.getFieldPathForName("m_flIntellect"))));
        for (int i=0;i<count;i++) if (relevant.contains(fields[i])) {dirty.add(e);return;}
    }
    @OnEntityDeleted(classPattern=HERO) public void remove(Entity e) {
        heroes.remove(e);dirty.remove(e);
    }
    @OnEntityCreated(classPattern=ITEM) public void create(Entity e) {changed.put(e.getHandle(),e);}
    @OnEntityUpdated(classPattern=ITEM) public void item(Entity e,FieldPath[] f,int n) {create(e);}
    @OnEntityDeleted(classPattern=ITEM) public void removeItem(Entity e) {
        changed.remove(e.getHandle());treads.remove(e.getHandle());
    }
    @OnCombatLogEntry public void log(Context c,CombatLogEntry e) {
        if (e.hasType()&&e.getType().name().equals("DOTA_COMBATLOG_ITEM")&&e.hasInflictorName()
                &&"item_power_treads".equals(e.getInflictorName())) {
            used=true;
            out.println("use "+c.getTick()+" "+e.getAttackerName());
        }
    }
    @Order(1) @OnTickEnd public void tick(Context c,boolean synthetic) {
        if (used) {
            for (var pair:heroes.entrySet()) {
                Entity hero=pair.getKey();
                if (!hero.isActive()||!hero.isExistent()) continue;
                for (int i=0;i<6;i++) {
                    int h=num(hero,"m_hItems."+SHORT[i]);
                    if (!treads.containsKey(h)&&!changed.containsKey(h)) continue;
                    int before=treads.getOrDefault(h,-1),after=changed.containsKey(h)?num(changed.get(h),"m_iStat"):before;
                    Stats a=pair.getValue(),b=stats(hero);
                    out.println("stat "+c.getTick()+" "+hero.getHandle()+" "+h+" "+before+" "+after+" "+
                        (a==null?"-1 -1 -1":a.hp+" "+a.mana+" "+a.level)+" "+b.hp+" "+b.mana+" "+b.level+
                        (a==null?"":" "+(b.str-a.str)+" "+(b.agi-a.agi)+" "+(b.intelligence-a.intelligence)));
                }
            }
            used=false;
        }
        for (Entity e:dirty) heroes.put(e,stats(e));
        for (Entity e:changed.values()) treads.put(e.getHandle(),num(e,"m_iStat"));
        dirty.clear();changed.clear();
    }
    public static void main(String[] args)throws Exception {
        try (var source=new MappedFileSource(args[0]);var out=new PrintWriter(System.out)) {
            new SimpleRunner(source).runWith(new TreadsAudit(out));
            if (out.checkError()) throw new IOException("Writing treads observations failed");
        }
    }
}
