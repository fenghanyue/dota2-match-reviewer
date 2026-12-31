package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;
import java.io.IOException;
import skadistats.clarity.model.Entity;

/**
 * The dedicated observation reads exactly slots 0..8 in original order, every other
 * tick and on a packet explicitly requested by the owner. It reports the first matching
 * handle or absence. Only the subscriber decides the meaning of a change.
 */
final class BattleSlotObservation {
    interface Observation {
        void receive(int slot,int tick,Point position,int handle) throws IOException;
    }

    private final BattleRegistry registry;
    private final BattleFeed game;
    private final boolean[] requested=new boolean[10];
    private BattleSignal.Listener<Observation> subscriber;

    BattleSlotObservation(BattleRegistry registry,BattleFeed game) {
        this.registry=registry;
        this.game=game;
    }

    void announce(int slot) {
        if (slot>=0) registry.enable(BattleProviders.WATCH_OWNER);
    }

    void listen(String owner, Observation observation) {
        if (subscriber!=null || !owner.equals(BattleProviders.WATCH_OWNER)) throw new IllegalStateException(owner);
        subscriber=new BattleSignal.Listener<>(owner,0,observation,game.profile,"inventory");
    }

    void request(int slot){requested[slot]=true;}

    void read(Entity e,int j,Point p,int t,int pickedUp) throws IOException {
        if ((t&1)==0 || pickedUp==j || requested[j]) {
            if (BattleProviders.WATCH_SLOT==null) return;
            int held=0;
            for (int s=0;s<9;s++) {
                Entity item=game.reference(e,"m_hItems."+SHORT[s]);
                if (BattleProviders.WATCH_SLOT.equals(game.entityKey(item,"item"))) {held=handle(item);break;}
            }
            if (subscriber==null && held!=0) registry.enable(BattleProviders.WATCH_OWNER);
            if (subscriber!=null) try (var timing=subscriber.enter()) {
                subscriber.handle.receive(j,t,p,held);
            }
        }
    }

    void clear(){java.util.Arrays.fill(requested,false);}
}
