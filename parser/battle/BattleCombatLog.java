package io.github.fenghanyue.dotareplay;

import java.util.*;
import static io.github.fenghanyue.dotareplay.BattleEvidence.*;

/** Combat log records waiting for the packet boundary. */
final class BattleCombatLog {
    final List<Log> logs=new ArrayList<>();
    final List<OpeningCast> opening=new ArrayList<>();
    // Clarity can dispatch the final combat log after the game-clock
    // listener has already processed OnTickEnd. Keep the packet's actual
    // clock boundary as well as its tick. Later packets are postgame.
    static boolean closingLog(int tick,int endTick,double stamp,double endTime) {
        return endTick>=0 && tick==endTick && stamp<=endTime;
    }
}
