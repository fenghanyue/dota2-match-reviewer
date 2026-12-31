package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayExport.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.event.Insert;
import skadistats.clarity.model.*;
import skadistats.clarity.processor.entities.*;
import skadistats.clarity.processor.stringtables.*;

/** Public map units. Keep their clocks and visibility independent of hero observations. */
@UsesEntities @UsesStringTable("UnitNames")
public final class BattleCreeps {
    // CombatLogNames carries lane and attack type, EntityNames just the lane class.
    static boolean laneTarget(String log,String actual,int team) {
        if (!actual.equals("npc_dota_creep_lane") || (team!=2 && team!=3)) return false;
        String prefix=team==2?"npc_dota_creep_goodguys_":"npc_dota_creep_badguys_";
        return log.startsWith(prefix) && (log.endsWith("melee") || log.endsWith("ranged"));
    }

    private static final String TYPES="CDOTA_BaseNPC_Creep_(Lane|Siege|Neutral)|CDOTA_Unit_(Roshan|Miniboss)";
    @Insert private StringTables tables;
    private final Map<DTClass,Fields> fields=new IdentityHashMap<>();
    private final Map<Entity,Unit> units=new IdentityHashMap<>();
    private final List<Unit> dirty=new ArrayList<>();
    private final Map<String,Integer> names=new LinkedHashMap<>();
    private final List<List<Integer>> tracks=new ArrayList<>();
    private int points, previous;

    // Resolve property paths once per network class, outside the position hot path.
    private static final class Fields {
        final FieldPath cellX,cellY,vecX,vecY,hp,max,life,waiting,team,control,ancient,definition;
        Fields(Entity e) {
            cellX=e.getFieldPathForName("CBodyComponent.m_cellX");
            cellY=e.getFieldPathForName("CBodyComponent.m_cellY");
            vecX=e.getFieldPathForName("CBodyComponent.m_vecX");
            vecY=e.getFieldPathForName("CBodyComponent.m_vecY");
            hp=e.getFieldPathForName("m_iHealth");
            max=e.getFieldPathForName("m_iMaxHealth");
            life=e.getFieldPathForName("m_lifeState");
            waiting=e.getFieldPathForName("m_bIsWaitingToSpawn");
            team=e.getFieldPathForName("m_iTeamNum");
            control=e.getFieldPathForName("m_iIsControllableByPlayer64");
            ancient=e.getFieldPathForName("m_bIsAncient");
            definition=e.getFieldPathForName("m_iUnitNameStringTableIndex");
        }
        boolean relevant(FieldPath p) {
            return p.equals(cellX)||p.equals(cellY)||p.equals(vecX)||p.equals(vecY)
                ||p.equals(hp)||p.equals(max)||p.equals(life)||p.equals(waiting)||p.equals(team)
                ||p.equals(control)||p.equals(ancient)||p.equals(definition);
        }
    }
    static int kind(String type,String name,int team,boolean ancient) {
        if (name==null) return -1;
        if (team==4) {
            if (type.equals("CDOTA_Unit_Roshan")) return 6;
            if (type.equals("CDOTA_Unit_Miniboss")) return 7;
            // Summons such as Lycan wolves use the neutral network class too.
            if (type.equals("CDOTA_BaseNPC_Creep_Neutral") &&
                    (name.startsWith("npc_dota_neutral_")||name.equals("npc_dota_dark_troll_warlord_skeleton_warrior")))
                return ancient ? 5 : 4;
            return -1;
        }
        if (team!=2 && team!=3) return -1;
        if (type.equals("CDOTA_BaseNPC_Creep_Siege")) return 3;
        if (!type.equals("CDOTA_BaseNPC_Creep_Lane")) return -1;
        if (name.contains("_flagbearer")) return 2;
        if (name.contains("_ranged")) return 1;
        return name.contains("_melee") ? 0 : -1;
    }
    private final class Unit {
        final Entity e;
        final Fields f;
        boolean pending,deleted;
        int definition=-1,side;
        boolean ancient;
        Track track;
        Unit(Entity e) {
            this.e=e;
            f=fields.computeIfAbsent(e.getDtClass(),c->new Fields(e));
        }
        void queue() {
            if (!pending) {pending=true;dirty.add(this);}
        }
        int number(FieldPath path) {return path==null?-1:integer(e.getPropertyForFieldPath(path),-1);}
        int coordinate(FieldPath cell,FieldPath vec) {
            int origin=number(cell);
            if (origin<0||vec==null) return -1;
            return Math.round(origin*128f+real(e.getPropertyForFieldPath(vec),Float.NaN));
        }
        void stop(int t) throws IOException {
            if (track!=null) {track.close(t);track=null;}
        }
        void update(int t) throws IOException {
            pending=false;
            if (deleted||!e.isExistent()||!e.isActive()||number(f.life)!=0||
                    f.waiting==null||!Boolean.FALSE.equals(e.getPropertyForFieldPath(f.waiting))) {stop(t);return;}
            int hp=number(f.hp),max=number(f.max),team=number(f.team),id=number(f.definition);
            Number control=f.control==null?null:e.getPropertyForFieldPath(f.control);
            if (hp<=0||max<=0||id<0||control!=null&&control.longValue()!=0) {stop(t);return;}
            int x=coordinate(f.cellX,f.vecX),y=coordinate(f.cellY,f.vecY);
            if (x<=0||x>=32768||y<=0||y>=32768) {stop(t);return;}
            boolean isAncient=team==4&&f.ancient!=null&&Boolean.TRUE.equals(e.getPropertyForFieldPath(f.ancient));
            if (track==null||definition!=id||side!=team||ancient!=isAncient) {
                stop(t);
                StringTable table=tables.forName("UnitNames");
                if (table==null||!table.hasIndex(id)) return;
                String key=safe(table.getNameByIndex(id));
                int kind=kind(name(e),key,team,isAncient);
                if (kind<0||key.length()>96) return;
                definition=id;side=team;ancient=isAncient;
                int index=names.computeIfAbsent(key,k->names.size());
                if (index>=1024||tracks.size()>=50000) throw new SizeLimit();
                track=new Track(e.getHandle(),index,kind,team);
            }
            int percent=Math.max(1,Math.min(100,Math.round(hp*100f/max)));
            track.sample(previous,t,x,y,percent);
        }
    }
    @OnEntityCreated(classPattern=TYPES)
    public void create(Entity e) {
        Unit u=new Unit(e);units.put(e,u);u.queue();
    }
    @OnEntityDeleted(classPattern=TYPES)
    public void delete(Entity e) {
        Unit u=units.remove(e);
        if (u!=null) {u.deleted=true;u.queue();}
    }
    @OnEntityEntered(classPattern=TYPES)
    public void enter(Entity e) {Unit u=units.get(e);if (u!=null) u.queue();}
    @OnEntityLeft(classPattern=TYPES)
    public void leave(Entity e) {Unit u=units.get(e);if (u!=null) u.queue();}
    @OnEntityUpdated(classPattern=TYPES)
    public void change(Entity e,FieldPath[] paths,int count) {
        Unit u=units.get(e);
        if (u==null||u.pending) return;
        for (int i=0;i<count;i++) if (u.f.relevant(paths[i])) {u.queue();break;}
    }
    void tick(int t) throws IOException {
        for (Unit u:dirty) u.update(t);
        dirty.clear();
        previous=t;
    }
    Map<String,Object> finish(int duration) throws IOException {
        for (Unit u:units.values()) u.stop(duration+1);
        // Entity callbacks continue during postgame, after the last tick().
        // A deletion then leaves the final in-game track only in this queue.
        for (Unit u:dirty) u.stop(duration+1);
        tracks.removeIf(row->row.get(4)<=row.get(5));
        Map<String,Object> result=new LinkedHashMap<>();
        result.put("version",1);result.put("names",names.keySet());result.put("tracks",tracks);
        return result;
    }

    // A row holds a full entity handle, definition, kind, team, exclusive end,
    // then absolute t,x,y,hp% and delta-t,dx,dy,hp%. Negative dt starts a jump.
    // Maintain the intersection of allowed slopes from the last written point.
    // When either axis leaves it, the previous point closes a valid segment.
    final class Track {
        final List<Integer> row=new ArrayList<>();
        int anchor=-1,ax,ay,last=-1,lx,ly,health;
        double minX,maxX,minY,maxY;
        Track(int handle,int index,int kind,int team) {
            Collections.addAll(row,handle,index,kind,team,0);tracks.add(row);
        }
        void emit(int t,int x,int y,int hp,boolean jump) throws IOException {
            if (t<=anchor) return;
            if (++points>1200000) throw new SizeLimit();
            row.add(anchor<0?t:jump?anchor-t:t-anchor);row.add(x-ax);row.add(y-ay);row.add(hp);
            anchor=t;ax=x;ay=y;
            minX=minY=Double.NEGATIVE_INFINITY;maxX=maxY=Double.POSITIVE_INFINITY;
        }
        void flush() throws IOException {emit(last,lx,ly,health,false);}
        void sample(int prior,int t,int x,int y,int hp) throws IOException {
            if (last>=t) return;
            if (last<0) emit(t,x,y,hp,false);
            else {
                if (x==lx&&y==ly&&hp==health) return;
                // Movement normally updates every one or two 30 Hz ticks.
                // Hold the last position through any longer pause, even
                // after a health change just before movement resumes.
                boolean idle=t-last>70&&prior>last&&(x!=lx||y!=ly);
                if (idle&&prior<t) {
                    flush();emit(prior,lx,ly,health,false);
                }
                // Resume can share the previous tick's clock. Hold until
                // this packet, then step to its position. Emitting two
                // anchors at t would divide by zero and lose later turns.
                boolean jump=(idle&&prior>=t)||Math.hypot(x-lx,y-ly)>Math.max(128,(t-Math.max(prior,last))*2.5);
                if (jump||hp!=health) {
                    flush();emit(t,x,y,hp,jump);
                } else {
                    double dt=t-anchor,vx=(x-ax)/dt,vy=(y-ay)/dt;
                    if (vx<minX||vx>maxX||vy<minY||vy>maxY) {
                        flush();dt=t-anchor;vx=(x-ax)/dt;vy=(y-ay)/dt;
                    }
                    double tolerance=5/dt;
                    minX=Math.max(minX,vx-tolerance);maxX=Math.min(maxX,vx+tolerance);
                    minY=Math.max(minY,vy-tolerance);maxY=Math.min(maxY,vy+tolerance);
                }
            }
            last=t;lx=x;ly=y;health=hp;
        }
        void close(int end) throws IOException {
            // A frozen clock or the authoritative end time may replace
            // one or more previous estimates. Drop the whole invalid tail.
            if (last<end) flush();
            while (anchor>=end&&row.size()>9) {
                int i=row.size()-4;
                anchor-=Math.abs(row.get(i));
                row.subList(i,i+4).clear();
            }
            row.set(4,end);
        }
    }
}
