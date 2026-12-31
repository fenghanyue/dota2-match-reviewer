package io.github.fenghanyue.dotareplay;

import java.util.*;
import skadistats.clarity.wire.shared.demo.proto.DemoUserMessages.CUserMsg_ParticleManager;

final class BattleParticlePacketsTest {
  public static void main(String[] args) throws Exception {
    var data = new BattleTestFeed();
    var registry = new BattleRegistry(ReplayProfile.OFF);
    var decoder = new BattleExport(data.feed, "dota_v7055", registry);
    var packets = registry.require(BattleParticlePackets.class);
    var events = registry.require(BattleParticleEvents.class);
    var object = registry.require(BattleObjectEvents.class);
    var store = registry.require(BattleParticles.class);
    var calls = new ArrayList<String>();
    events.control.on("alpha", (p, m) -> calls.add("point " + m.getIndex()));
    events.observed.on("probe", 0, (index, m) -> calls.add("msg " + index));
    events.arrivals.on("probe", 0, () -> calls.add("arrivals"));
    events.destroy.on("alpha", (id, p) -> calls.add("destroy " + id));
    object.particleRemoved.on("probe", 0, id -> calls.add("retire " + id));
    events.advance.on(
        "alpha",
        (id, p, t) -> {
          calls.add("alpha " + id);
          return store.endedParticles.contains(id);
        });
    events.advance.on(
        "beta",
        (id, p, t) -> {
          calls.add("beta " + id);
          return false;
        });
    events.clipped.on("beta", (id, p) -> calls.add("clip " + id));
    var first = new BattleParticles.Particle("resource", 101, 100);
    first.provider = "alpha";
    first.dirty = false;
    var second = new BattleParticles.Particle("resource", 101, 103);
    second.provider = "beta";
    store.particles.put(44, first);
    store.particles.put(13, second);
    var attachment = first.local(StringBuilder.class, StringBuilder::new);
    attachment.append("local");
    assert first.local(StringBuilder.class, StringBuilder::new) == attachment;
    assert second.local(StringBuilder.class, StringBuilder::new).length() == 0;
    var msg = CUserMsg_ParticleManager.newBuilder().setIndex(44);
    decoder.particle(msg.buildPartial());
    assert calls.isEmpty() && !first.dirty;
    data.clock.active = true;
    decoder.particle(msg.buildPartial());
    assert first.dirty;
    msg.getDestroyParticleBuilder();
    decoder.particle(msg.buildPartial());
    decoder.particle(msg.buildPartial());
    assert store.endedParticles.equals(Set.of(44));
    packets.flush(49);
    packets.clearPacket();
    assert store.endedParticles.isEmpty() && store.particles.keySet().equals(Set.of(13));
    packets.finish();
    assert calls.equals(
            List.of(
                "msg 44",
                "point 44",
                "arrivals",
                "retire 44",
                "destroy 44",
                "alpha 44",
                "beta 13",
                "clip 13"))
        : calls;
    packets.reset();
    assert store.particles.isEmpty();
    System.out.println(
        "OK control point dispatch, private attachment, duplicate destruction, observed order and"
            + " packet cleanup");
  }
}
