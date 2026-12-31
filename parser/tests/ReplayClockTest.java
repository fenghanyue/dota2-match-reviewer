package io.github.fenghanyue.dotareplay;

import java.util.*;

final class ReplayClockTest {
  public static void main(String[] args) {
    var rules = new RawEntity(5);
    var c = new ReplayClock();
    assert c.advance(99, 30, rules) == ReplayClock.Packet.PREGAME;
    assert !c.active && c.startTick < 0;
    rules
        .with("m_pGameRules.m_flGameStartTime", 25.125)
        .with("m_pGameRules.m_nTotalPausedTicks", 5);
    assert c.advance(100, 32.25, rules) == ReplayClock.Packet.LIVE;
    assert c.active && c.seconds() == 0;
    rules.with("m_pGameRules.m_bGamePaused", true);
    assert c.advance(130, 20, rules) == ReplayClock.Packet.LIVE;
    assert c.seconds() == 0 && c.tickMs == 32.25;
    rules.with("m_pGameRules.m_bGamePaused", false).with("m_pGameRules.m_nTotalPausedTicks", 35);
    c.advance(135, 60, rules);
    assert c.seconds() == 0.161 && c.millis() == 161;
    assert Arrays.equals((Object[]) c.pauses.get(0), new Object[] {130, 135});
    rules.with("m_pGameRules.m_flGameEndTime", 25.375);
    assert c.advance(139, 32.25, rules) == ReplayClock.Packet.LIVE && !c.active;
    assert c.seconds() == 0.25 && c.endTick == 139;
    assert c.advance(140, 32.25, rules) == ReplayClock.Packet.ENDED;
    assert c.seconds() == 0.25 && c.endTick == 139;
    System.out.println("OK clock, pause accounting, invalid tick duration and closing packet");
  }
}
