package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;

import skadistats.clarity.model.*;

/** Match-local evidence and event handlers for meepo. */
final class HeroMeepoEvents {

  static void install(BattleRegistry registry) {
    new HeroMeepoEvents(registry);
  }

  private HeroMeepoEvents(BattleRegistry registry) {
    registry.require(BattleActors.class).secondary.on("meepo", this::secondary);
  }

  private boolean secondary(Log l, Entity other, int source, Order o) {
    return l.actor().equals("meepo");
  }
}
