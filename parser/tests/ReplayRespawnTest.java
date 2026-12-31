package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.util.*;

final class ReplayRespawnTest {
  public static void main(String[] args) {
    var events = new ReplayRespawn();
    var clock = new ReplayClock();
    clock.startTime = 120;
    var actor = new RawEntity(14);
    String time = "r.m_iRespawnSeconds", bought = "r.m_flLastBuybackTime";
    actor.with(time, -1).with(bought, 119.9);
    events.trackRespawn(1, 30, "r.", actor, clock);
    assert events.respawnEvents.isEmpty();
    actor.with(time, 10);
    events.trackRespawn(1, 31, "r.", actor, clock);
    actor.with(bought, 120d);
    clock.estimatedClock = 1.06666;
    events.trackRespawn(1, 32, "r.", actor, clock);
    actor.with(time, 9);
    events.trackRespawn(1, 33, "r.", actor, clock);
    assert events.respawnEvents.size() == 2;
    assert Arrays.equals((Object[]) events.respawnEvents.get(1), a(32, 1.067, 1, 0, "buyback"));
    actor.with(time, 0);
    events.trackRespawn(1, 34, "r.", actor, clock);
    actor.with(time, 18);
    events.trackRespawn(1, 35, "r.", actor, clock);
    assert Arrays.equals((Object[]) events.respawnEvents.get(2), a(35, 1.067, 1, 18));
    actor.with(time, 0).with(bought, 121d);
    events.trackRespawn(1, 36, "r.", actor, clock);
    assert Arrays.equals((Object[]) events.respawnEvents.get(3), a(36, 1.067, 1, 0, "buyback"));
    events.trackRespawn(2, 36, "r.", actor, clock);
    assert Arrays.equals((Object[]) events.respawnEvents.get(4), a(36, 1.067, 2, 0));
    System.out.println(
        "OK buyback edge, delayed countdown reset, repeated packets and independent slots");
  }
}
