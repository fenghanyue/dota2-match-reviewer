package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayExport.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import io.github.fenghanyue.dotareplay.BattleRegions.Area;
import java.io.IOException;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.processor.entities.*;
import skadistats.clarity.wire.dota.common.proto.DOTAUserMessages.*;
import skadistats.clarity.wire.shared.demo.proto.DemoUserMessages.CUserMsg_ParticleManager;

/**
 * Pair creation, control point, removal and dispatch by resource identity. One visit per live
 * index.
 */
final class BattleParticlePackets {
  private final BattleFeed game;
  private final BattleInput input;
  private final BattleParticles effects;
  private final BattleRegions areaRows;
  private final BattleEntityEvents unitsIn;
  private final BattleObjectEvents objectsIn;
  private final BattleParticleEvents particlesIn;

  BattleParticlePackets(BattleRegistry registry) {
    this.game = registry.require(BattleFeed.class);
    this.input = registry.require(BattleInput.class);
    this.effects = registry.require(BattleParticles.class);
    this.areaRows = registry.require(BattleRegions.class);
    this.unitsIn = registry.require(BattleEntityEvents.class);
    this.objectsIn = registry.require(BattleObjectEvents.class);
    this.particlesIn = registry.require(BattleParticleEvents.class);
  }

  void particle(CUserMsg_ParticleManager m) {
    if (!game.active()) return;
    int id = m.getIndex();
    if (particlesIn.existing(id, m)) return;
    if (m.hasDestroyParticle()) {
      effects.endedParticles.add(id);
      return;
    }
    if (m.hasCreateParticle()) {
      var cr = m.getCreateParticle();
      String res = input.resource(cr.getParticleNameIndex());
      if (res.isEmpty() || effects.particles.size() >= 4096) return;
      String provider = particlesIn.provider(res);
      if (particlesIn.create(provider, res, id, m)) return;
      int owner = cr.getEntityHandle(), source = cr.getEntityHandleForModifiers();
      unitsIn.resource(BattleProviders.observedResource(res), res, owner);
      Particle created = new Particle(res, good(source) ? source : owner, owner);
      created.provider = provider;
      created.created = input.now;
      effects.particles.put(id, created);
    }
    particlesIn.observed(id, m);
    Particle p = effects.particles.get(id);
    if (p == null || p.used) return;
    p.dirty = true;
    particlesIn.control(p.provider, p, m);
  }

  void flush(int tick) throws IOException {
    particlesIn.arrivals();
    for (int id : effects.endedParticles) {
      objectsIn.particleRemoved(id);
      Particle p = effects.particles.get(id);
      if (p != null) particlesIn.destroy(p.provider, id, p);
      Area z = areaRows.particleAreas.remove(id);
      if (z != null) z.particleEnd();
    }
    objectsIn.beforeParticles(tick);
    // Some CPs arrive in a subsequent packet. Retain only the
    // creation window. A consumed instance cannot prove another cast.
    for (var it = effects.particles.entrySet().iterator(); it.hasNext(); ) {
      var pair = it.next();
      Particle p = pair.getValue();
      if (particlesIn.advance(p.provider, pair.getKey(), p, tick)) it.remove();
    }
    objectsIn.afterParticles(tick);
  }

  void finish() throws IOException {
    for (var pair : effects.particles.entrySet()) {
      Particle p = pair.getValue();
      particlesIn.clipped(p.provider, pair.getKey(), p);
    }
  }

  void reset() {
    effects.particles.clear();
  }

  void clearPacket() {
    effects.endedParticles.clear();
  }
}
