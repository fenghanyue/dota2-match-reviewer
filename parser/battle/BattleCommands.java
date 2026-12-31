package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;
import java.util.*;
import static io.github.fenghanyue.dotareplay.BattleEvidence.*;

/** Ordered commands, pending points and raw button transitions. */
final class BattleCommands {
    final Deque<Order> orders=new ArrayDeque<>();
    // When a hero has to walk into range, the cast log can arrive more
    // than three seconds later. Retain one uninterrupted direct order.
    static final int ORDER_TICKS=90;
    final Order[] pendingAim=new Order[10];
    static boolean lateAim(int age,int type,boolean point,int target,int confirmed) {
        if (age<=ORDER_TICKS || age>120) return false;
        return type==5 ? point && confirmed==0 : type==6 && good(confirmed) && target==confirmed;
    }
    final Map<Integer,Integer> autoOrders=new LinkedHashMap<>();
    final Set<Integer> autoChanges=new HashSet<>();
    final Map<Integer,Integer> consumedOrders=new HashMap<>();
}
