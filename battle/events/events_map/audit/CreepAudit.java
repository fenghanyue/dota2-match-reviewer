package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;
import java.io.*;
import java.util.*;
import skadistats.clarity.event.Insert;
import skadistats.clarity.model.*;
import skadistats.clarity.processor.entities.*;
import skadistats.clarity.processor.reader.OnTickEnd;
import skadistats.clarity.processor.runner.*;
import skadistats.clarity.processor.stringtables.*;
import skadistats.clarity.source.MappedFileSource;

/**
 * Independent DEM snapshots. Scan the whole active population once per game
 * second. Never instantiate the exporter or reuse its update queue or paths.
 */
@UsesEntities @UsesStringTable("UnitNames")
public final class CreepAudit {
    static void subscribe(BattleAuditRun session, String key) throws Exception {
        var audit = new CreepAudit();
        audit.output = session.open(key);
        session.add(audit, audit::verifyComplete);
    }

    java.io.PrintStream output = System.out;
    @Insert private StringTables tables;
    private final Set<Entity> population = new LinkedHashSet<>();
    private final Set<Entity> moved = new HashSet<>();
    private final Map<DTClass,Set<FieldPath>> coords = new IdentityHashMap<>();
    private Entity rules;
    private int start = -1, initial, lastSecond = -1;
    private boolean finished;

    @OnEntityCreated public void add(Entity e) {
        String type=name(e);
        if (type.endsWith("GamerulesProxy")) rules=e;
        if (type.startsWith("CDOTA_BaseNPC_Creep_") || type.equals("CDOTA_Unit_Roshan")
                || type.equals("CDOTA_Unit_Miniboss")) population.add(e);
    }
    @OnEntityDeleted public void remove(Entity e) {population.remove(e);}
    @OnEntityUpdated(classPattern="CDOTA_BaseNPC_Creep_.*|CDOTA_Unit_(Roshan|Miniboss)")
    public void change(Entity e,FieldPath[] paths,int count) {
        Set<FieldPath> position=coords.computeIfAbsent(e.getDtClass(),k->Set.of(
            e.getFieldPathForName("CBodyComponent.m_cellX"),e.getFieldPathForName("CBodyComponent.m_cellY"),
            e.getFieldPathForName("CBodyComponent.m_vecX"),e.getFieldPathForName("CBodyComponent.m_vecY")));
        for (int i=0;i<count;i++) {
            if (position.contains(paths[i])) {
                moved.add(e);break;
            }
        }
    }
    @OnTickEnd public void observe(Context c,boolean synthetic) {
        try {
            if (finished||rules==null||real(p(rules,"m_pGameRules.m_flGameStartTime"),0)<=0) return;
            int total=integer(n(rules,"m_pGameRules.m_nTotalPausedTicks"),0);
            if (start<0) {start=c.getTick();initial=total;}
            if (real(p(rules,"m_pGameRules.m_flGameEndTime"),0)>0) {finished=true;return;}
            if (synthetic||Boolean.TRUE.equals(p(rules,"m_pGameRules.m_bGamePaused"))) return;
            int elapsed=(int)Math.round((c.getTick()-start-total+initial)*(double)c.getMillisPerTick());
            if (elapsed/1000<=lastSecond) return;
            lastSecond=elapsed/1000;
            StringTable names=tables.forName("UnitNames");
            StringBuilder line=new StringBuilder().append(elapsed);
            for (Entity e:population) {
                if (!e.isActive()||!e.isExistent()||Boolean.TRUE.equals(p(e,"m_bIsWaitingToSpawn"))
                        ||integer(n(e,"m_lifeState"),0)!=0) continue;
                int team=integer(n(e,"m_iTeamNum"),0),i=integer(n(e,"m_iUnitNameStringTableIndex"),-1);
                int hp=integer(n(e,"m_iHealth"),0),max=integer(n(e,"m_iMaxHealth"),0);
                Number owners=n(e,"m_iIsControllableByPlayer64");
                if (i<0||!names.hasIndex(i)||hp<=0||max<=0||owners!=null&&owners.longValue()!=0) continue;
                String key=names.getNameByIndex(i);
                if (team==4) {
                    if (!key.startsWith("npc_dota_neutral_")&&!key.equals("npc_dota_roshan")
                            &&!key.equals("npc_dota_miniboss")&&!key.equals("npc_dota_dark_troll_warlord_skeleton_warrior")) continue;
                } else if ((team!=2&&team!=3)||!(key.startsWith("npc_dota_creep_goodguys_")
                        ||key.startsWith("npc_dota_creep_badguys_")||key.startsWith("npc_dota_goodguys_siege")
                        ||key.startsWith("npc_dota_badguys_siege"))) continue;
                Float x=coord(e,"X"),y=coord(e,"Y");
                if (x==null||y==null||x<=0||y<=0) continue;
                line.append(' ').append(e.getHandle()).append(',').append(key).append(',').append(team)
                    .append(',').append(x).append(',').append(y).append(',').append(hp).append(',').append(max)
                    .append(',').append(moved.contains(e)?1:0)
                    .append(',').append(Boolean.TRUE.equals(p(e,"m_bIsAncient"))?1:0);
            }
            output.println(line);
        } finally {moved.clear();}
    }
    void verifyComplete() throws java.io.IOException {
        if (!finished||lastSecond<1) throw new IOException("Missing complete match");
    }

    public static void main(String[] args) throws Exception {
        CreepAudit audit=new CreepAudit();
        try(var source=new MappedFileSource(args[0])) {
            if (args.length>1) {
                try (PrintWriter out=new PrintWriter(args[1],java.nio.charset.StandardCharsets.UTF_8)) {
                    new SimpleRunner(source).runWith(audit,BattleAuditRegistry.companion("units",out));
                    if (out.checkError()) throw new IOException("Writing paired observations failed");
                }
            } else new SimpleRunner(source).runWith(audit);
        }
        audit.verifyComplete();
    }
}
