package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;
import java.io.IOException;
import java.util.*;
import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.BattlePositions.Path;

/** Particle handles, raw control points, attachments and observations waiting for dispatch. */
final class BattleParticles {
    private final BattleInput input;
    private final BattleJournal journal;
    BattleParticles(BattleInput input,BattleJournal journal){this.input=input;this.journal=journal;}
    static final class Particle {
        final String name;
        final int caster,owner;
        Point origin,end,axis;
        Point[] shards;
        float rx,ry,rz,width,waveDuration,startZ,endZ,ux,uy,speed,fowRadius,springCharge=-1;
        int binding,victim,chain,age,created,plasmaTurn;
        int song=-1;
        float graspDelay,graspRadius;
        boolean dirty=true,used;
        Curve curve;
        Shot shot;
        Particle(String name,int caster,int owner){this.name=name;this.caster=caster;this.owner=owner;}
    }
    // The vector form of Illusory Orb has no linear projectile message.
    // CP1 gives its origin, CP0 is repeatedly updated until destruction.
    final class Curve {
        final Cast cast;
        final Point origin;
        final int from;
        final Path trail=new Path(journal);
        Curve(Cast c,Point origin) {
            this.cast=c;this.origin=origin;
            from=Math.max(c.time(),input.now);
        }
        void finish(int id,int end,boolean clipped) throws IOException {
            if (end<=from || trail.data.size()<6) {journal.note("shortTrail");return;}
            journal.add(journal.flights,from,end,journal.key(cast.key()),cast.slot(),-1,1,cast.id(),cast.source(),0,id,
                origin.ix(),origin.iy(),0,trail.data,0,clipped?5:6,cast.ability(),BattleRules.PARTICLE);
        }
    }
    final Map<Integer,Particle> particles=new LinkedHashMap<>();
    final Set<Integer> endedParticles=new HashSet<>();
    static final class Shot {
            final Cast cast;
            final int from;
            final Point origin,aim;
            final float speed;
            final int radius;
            Shot(Cast cast,int from,Point origin,Point aim,float speed,int radius){
                this.cast=cast;
                this.from=from;
                this.origin=origin;
                this.aim=aim;
                this.speed=speed;
                this.radius=radius;
            }
        boolean reaches(Point hit) {
            double dx=aim.x()-origin.x(),dy=aim.y()-origin.y(),len=origin.distance(aim);
            double x=hit.x()-aim.x(),y=hit.y()-aim.y(),along=(dx*x+dy*y)/len;
            return Math.abs(x*dy-y*dx)<len && along>=-1 && along<=speed/30+1;
        }
    }

    final ArrayList<Shot> arrivals=new ArrayList<>();
    void finishShot(Shot shot,int id,int end,boolean clipped) throws IOException {
        float len=shot.origin.distance(shot.aim);
        float scale=shot.speed/len;
        Object[] row=a(shot.from,Math.max(shot.from,end),journal.key(shot.cast.key()),shot.cast.slot(),-1,2,
            shot.cast.id(),shot.cast.source(),0,id,shot.origin.x(),shot.origin.y(),
            (shot.aim.x()-shot.origin.x())*scale,(shot.aim.y()-shot.origin.y())*scale,0,0,len,0,0,0);
        if (clipped) {
            row=Arrays.copyOf(row,21);
            row[20]=BattleRules.CLIPPED;
        } else arrivals.add(shot);
        journal.add(journal.flights,row);
    }

}
