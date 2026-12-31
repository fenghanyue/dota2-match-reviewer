package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;
import java.io.IOException;
import skadistats.clarity.model.*;
import static io.github.fenghanyue.dotareplay.BattleEvidence.*;

/** Raw packet combat records are observed in Clarity order, before any log rounding or filtering. */
final class BattleLogEvents {
    final BattleSignal<Combat> combat;
    final BattleSignal<DeathFlag> deathFlag;
    final BattleRoute<Addition> addition;
    final BattleRoute<RecordStatus> recordStatus;
    BattleLogEvents(BattleRegistry registry){
        var profile=registry.require(ReplayProfile.class);
        combat=new BattleSignal<>(profile,"combat");
        deathFlag=new BattleSignal<>(profile,"deathFlag");
        addition=new BattleRoute<>(registry,"addition");
        recordStatus=new BattleRoute<>(registry,"recordStatus");
    }
    interface Combat{ void receive(int t,CombatLogEntry e,String type,String actor,String target,String k,boolean realActor,boolean realTarget); }
    void combat(int t,CombatLogEntry e,String type,String actor,String target,String k,boolean realActor,boolean realTarget){
        var entries=combat.listeners();
        for (int i=0,size=entries.size();i<size;i++) {
            var listener=entries.get(i);
            try (var timing=listener.enter()){
                listener.handle.receive(t,e,type,actor,target,k,realActor,realTarget);
            }
        }
    }

    interface DeathFlag{ boolean receive(Log l,int j,Point p) throws IOException; }
    boolean deathFlag(Log l,int j,Point p) throws IOException{
        var entries=deathFlag.listeners();
        for (int i=0,size=entries.size();i<size;i++) {
            var listener=entries.get(i);
            try (var timing=listener.enter()){
                if (listener.handle.receive(l,j,p)) return true;
            }
        }
        return false;
    }

    interface Addition{ void receive(Log l) throws IOException; }
    void addition(String sourceKey, Log l) throws IOException{
        var listener=addition.owner(sourceKey);
        if(listener!=null) try(var timing=listener.enter()){
                listener.handle.receive(l);
        }
    }

    interface RecordStatus{ boolean receive(String type,String k,boolean realTarget); }
    boolean recordStatus(String sourceKey, String type,String k,boolean realTarget){
        var listener=recordStatus.owner(sourceKey);
        if(listener!=null) try(var timing=listener.enter()){
                return listener.handle.receive(type,k,realTarget);
        }
        return false;
    }
}
