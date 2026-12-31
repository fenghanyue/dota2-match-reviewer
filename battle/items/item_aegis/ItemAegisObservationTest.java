package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.SHORT;
import java.util.*;

/** Guard the exact existing scan cadence, including odd pickup/consumption ticks. */
final class ItemAegisObservationTest {
    public static void main(String[] args) throws Exception {
        var game=new BattleTestFeed();
        var reader=new BattleSlotObservation(new BattleRegistry(ReplayProfile.OFF),game.feed);
        var hero=new RawEntity(22);
        reader.read(hero,3,null,3,-1);
        assert hero.requests.isEmpty();
        reader.read(hero,3,null,4,-1);
        List<String> one=new ArrayList<>();
        for (int i=0;i<9;i++) one.add("m_hItems."+SHORT[i]);
        assert hero.requests.equals(one);
        reader.read(hero,3,null,5,3);
        reader.request(3);
        reader.read(hero,3,null,7,-1);
        reader.clear();
        reader.read(hero,3,null,9,-1);
        assert hero.requests.size()==27;
        assert hero.requests.subList(9,18).equals(one);
        assert hero.requests.subList(18,27).equals(one);
        assert BattleProviders.WATCH_OWNER.equals("item_aegis");
        assert BattleProviders.WATCH_SLOT.equals("aegis");
        assert BattleProviders.observedResource("dropped_aegis").equals("item_aegis");
        assert BattleProviders.modifierSource("modifier_aegis_regen").equals("item_aegis");
        System.out.println("OK Aegis cadence, slot order and packet requests");
    }
}
