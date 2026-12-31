package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;
import static io.github.fenghanyue.dotareplay.BattleEvidence.*;

/** Match-local evidence and event handlers for item_aegis. */
final class ItemAegisEvents {
    private final BattleInput input;
    private final BattleJournal journal;
    private final BattleFeed game;
    private final BattleSlotObservation slotsIn;

    static void install(BattleRegistry registry) {
        new ItemAegisEvents(registry);
    }

    private ItemAegisEvents(BattleRegistry registry) {
        input=registry.require(BattleInput.class);
        journal=registry.require(BattleJournal.class);
        game=registry.require(BattleFeed.class);
        slotsIn=registry.require(BattleSlotObservation.class);
        registry.require(BattleEntityEvents.class).resource.on("item_aegis",this::resource);
        registry.require(BattleCycle.class).opening.on("item_aegis",0,this::opening);
        registry.require(BattleCycle.class).positionsRecorded.on("item_aegis",0,this::positionsRecorded);
        registry.require(BattleLogEvents.class).deathFlag.on("item_aegis",0,this::deathFlag);
        registry.require(BattleLogEvents.class).addition.on("item_aegis",this::addition);
        registry.require(BattleLogEvents.class).recordStatus.on("item_aegis",this::recordStatus);
        registry.require(BattleSlotObservation.class).listen("item_aegis",this::held);
    }

    private final int[] aegis = new int[10];
    private final Set<Integer> groundShields=new HashSet<>();
    private final Set<Integer> triggered=new HashSet<>();
    private void resource(String res,int owner) {
            if (res.equals("dropped_aegis") && good(owner)) groundShields.add(owner);

    }
    private void opening(int t,int pickedUp,boolean synthetic) throws IOException {
        for (int id:groundShields) {
            Entity e=input.entity(id);
            Point p=position(e);
            if (e!=null && name(e).equals("CDOTA_Item_Physical") && p!=null)
                journal.add(journal.shields,input.now,0,-1,id,x(p),y(p),input.mask(e),t);
        }
        groundShields.clear();
        if (pickedUp>=0) {
            Point p=position(game.hero(pickedUp));
            journal.add(journal.globals,input.now,5,pickedUp,x(p),y(p),t);
        }

    }
    private void positionsRecorded(int t) throws IOException {
        triggered.clear();

    }
    private boolean deathFlag(Log l,int j,Point p) throws IOException {
            boolean consumed=good(aegis[j]) && (l.flags()&64)!=0;
            if (consumed) {
                triggered.add(j);slotsIn.request(j);
                journal.add(journal.shields,l.time(),2,j,aegis[j],x(p),y(p),l.mask(),l.tick());
            }
        return consumed;
    }
    private void addition(Log l) throws IOException {
                    int j=input.slot(l.target());
                    if (j>=0 && good(aegis[j]) && "modifier_aegis_regen".equals(l.name())) {
                        triggered.add(j);slotsIn.request(j);
                        journal.add(journal.shields,l.time(),3,j,aegis[j],0,0,l.mask(),l.tick());
                    }

    }
    private boolean recordStatus(String type,String k,boolean realTarget) {
        return type.equals("modifier_add") && "modifier_aegis_regen".equals(k) && realTarget;

    }
    private void held(int j,int t,Point p,int held) throws IOException {
                if (good(held) && held!=aegis[j])
                    journal.add(journal.shields,input.now,1,j,held,x(p),y(p),game.mask(j),t);
                if (good(aegis[j]) && aegis[j]!=held && !triggered.contains(j))
                    journal.add(journal.shields,input.now,4,j,aegis[j],0,0,game.mask(j),t);
                aegis[j]=held;
    }
}
