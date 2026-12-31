package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.util.*;

final class ReplayVisionTest {
  public static void main(String[] args) {
    var raw = new ReplayEntities(() -> null, () -> null);
    String word = "m_bNPCVisibleState." + SHORT[1];
    var radiant = new RawEntity(1).with(word, Long.MIN_VALUE);
    var dire = new RawEntity(2).with(word, 0L);
    raw.radiant = radiant;
    raw.dire = dire;
    var v = new ReplayVision(raw);
    var e = new ReplayEquipment(raw, ReplayProfile.OFF);
    var hero = new RawEntity(127).with("m_iCurrentLevel", 4);
    assert v.observe(0, 11, hero, e) && v.mask(0) == 13;
    assert Arrays.equals(v.times(0), a(11, -1));
    assert Arrays.deepEquals(v.lastKnown(0), a(null, null));
    assert hero.requests.size() == 12;
    assert !v.observe(0, 12, hero, e) && hero.requests.size() == 24;
    radiant.with(word, 0L);
    dire.with(word, Long.MIN_VALUE);
    hero.with("m_iCurrentLevel", 5);
    assert v.observe(0, 13, hero, e) && v.mask(0) == 14;
    Object[] seen = v.lastKnown(0);
    assert ((Object[]) seen[0])[1].equals(4) && seen[1] == null;
    assert Arrays.equals(v.times(0), a(12, 13));
    dire.with(word, 0L);
    hero.requests.clear();
    hero.with("m_iCurrentLevel", 6);
    assert v.observe(0, 14, hero, e) && v.mask(0) == 12 && hero.requests.isEmpty();
    assert ((Object[]) v.lastKnown(0)[1])[1].equals(5);
    raw.radiant = null;
    raw.dire = null;
    assert v.observe(0, 15, hero, e) && v.mask(0) == 0;
    assert Arrays.deepEquals(v.lastKnown(0), a(null, null));
    assert Arrays.equals(v.times(1), a(-1, -1));
    System.out.println("OK three visibility masks, lost bits, isolated last-seen and read cadence");
  }
}
