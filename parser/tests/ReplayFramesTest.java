package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.io.StringWriter;
import java.util.*;

final class ReplayFramesTest {
  public static void main(String[] args) throws Exception {
    var data = new BattleTestFeed();
    var writer = new StringWriter();
    var skills = new ReplayAbilities(data.roster, data.raw, ReplayProfile.OFF);
    var f =
        new ReplayFrames(
            writer,
            ReplayProfile.OFF,
            new ReplayEquipment(data.raw, ReplayProfile.OFF),
            skills,
            new ReplayStatistics(data.roster),
            data.vision,
            new ReplayBuildings());
    assert f.due(41, true) && !f.usesDelta();
    f.compact();
    f.sample(41, data.clock, data.roster, data.raw);
    assert f.usesDelta()
        && f.count() == 1
        && !f.due(44, true)
        && f.due(45, true)
        && f.due(44, false);
    data.clock.estimatedClock = 1.01182;
    f.sample(44, data.clock, data.roster, data.raw);
    assert f.count() == 2;
    String slots = "[null,null,null,null,null,null,null,null,null,null]";
    assert writer.toString().equals("[41,0.0," + slots + ",[]],[44,1.012," + slots + ",[]]")
        : writer;
    var delta = new FrameDelta();
    Object[] first = a(10, 20, 30, List.of((Object) a(40, 50)));
    var full = delta.frame(1, 0, List.of((Object) first), List.of());
    assert ((Object[]) full[2])[0] == first;
    Object[] same = a(10, 20, 30, List.of((Object) a(40, 50)));
    assert ((Object[]) delta.frame(2, .1, List.of((Object) same), List.of())[2])[0].equals(0);
    Object[] update = a(10, 24, 30, List.of((Object) a(40, 50)));
    var changed = delta.frame(3, .2, List.of((Object) update), List.of());
    assert Arrays.deepEquals((Object[]) changed[2], a((Object) a(-2, 24)));
    assert first[1].equals(20) && same[1].equals(20) && update[1].equals(24);
    var resized = delta.frame(4, .3, List.of(first, update), List.of());
    assert Arrays.deepEquals((Object[]) resized[2], a(first, update));
    System.out.println(
        "OK first, regular and final frames, null slots, deep repeat, delta mask and array resize");
  }
}
