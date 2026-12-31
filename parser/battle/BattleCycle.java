package io.github.fenghanyue.dotareplay;

import java.io.IOException;
import static io.github.fenghanyue.dotareplay.BattleEvidence.*;

/** Ordered lifecycle boundaries between packet decode and output. Each action subscribes only while relevant. */
final class BattleCycle {
    final BattleSignal<Reset> reset;
    final BattleSignal<Opening> opening;
    final BattleSignal<BeforeLogs> beforeLogs;
    final BattleSignal<AfterLogs> afterLogs;
    final BattleSignal<BeforeActions> beforeActions;
    final BattleSignal<AfterActions> afterActions;
    final BattleSignal<PositionsRecorded> positionsRecorded;
    BattleCycle(BattleRegistry registry){
        var profile=registry.require(ReplayProfile.class);
        reset=new BattleSignal<>(profile,"reset");
        opening=new BattleSignal<>(profile,"opening");
        beforeLogs=new BattleSignal<>(profile,"beforeLogs");
        afterLogs=new BattleSignal<>(profile,"afterLogs");
        beforeActions=new BattleSignal<>(profile,"beforeActions");
        afterActions=new BattleSignal<>(profile,"afterActions");
        positionsRecorded=new BattleSignal<>(profile,"positionsRecorded");
    }
    interface Reset{ void receive(); }
    void reset(){
        var entries=reset.listeners();
        for (int i=0,size=entries.size();i<size;i++) {
            var listener=entries.get(i);
            try (var timing=listener.enter()){
                listener.handle.receive();
            }
        }
    }

    interface Opening{ void receive(int t,int pickedUp,boolean synthetic) throws IOException; }
    void opening(int t,int pickedUp,boolean synthetic) throws IOException{
        var entries=opening.listeners();
        for (int i=0,size=entries.size();i<size;i++) {
            var listener=entries.get(i);
            try (var timing=listener.enter()){
                listener.handle.receive(t,pickedUp,synthetic);
            }
        }
    }

    interface BeforeLogs{ void receive(int t) throws IOException; }
    void beforeLogs(int t) throws IOException{
        var entries=beforeLogs.listeners();
        for (int i=0,size=entries.size();i<size;i++) {
            var listener=entries.get(i);
            try (var timing=listener.enter()){
                listener.handle.receive(t);
            }
        }
    }

    interface AfterLogs{ void receive(int t,boolean synthetic) throws IOException; }
    void afterLogs(int t,boolean synthetic) throws IOException{
        var entries=afterLogs.listeners();
        for (int i=0,size=entries.size();i<size;i++) {
            var listener=entries.get(i);
            try (var timing=listener.enter()){
                listener.handle.receive(t,synthetic);
            }
        }
    }

    interface BeforeActions{ void receive(int tick) throws IOException; }
    void beforeActions(int tick) throws IOException{
        var entries=beforeActions.listeners();
        for (int i=0,size=entries.size();i<size;i++) {
            var listener=entries.get(i);
            try (var timing=listener.enter()){
                listener.handle.receive(tick);
            }
        }
    }

    interface AfterActions{ void receive(int tick) throws IOException; }
    void afterActions(int tick) throws IOException{
        var entries=afterActions.listeners();
        for (int i=0,size=entries.size();i<size;i++) {
            var listener=entries.get(i);
            try (var timing=listener.enter()){
                listener.handle.receive(tick);
            }
        }
    }

    interface PositionsRecorded{ void receive(int t) throws IOException; }
    void positionsRecorded(int t) throws IOException{
        var entries=positionsRecorded.listeners();
        for (int i=0,size=entries.size();i<size;i++) {
            var listener=entries.get(i);
            try (var timing=listener.enter()){
                listener.handle.receive(t);
            }
        }
    }
}
