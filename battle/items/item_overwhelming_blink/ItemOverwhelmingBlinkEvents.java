package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import io.github.fenghanyue.dotareplay.BattleParticles.Particle;
import java.io.IOException;
import skadistats.clarity.model.*;

/** Match-local evidence and event handlers for item_overwhelming_blink. */
final class ItemOverwhelmingBlinkEvents {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattlePositions actors;
  private final BattleRules rules;
  private final BattleParticles effects;

  static void install(BattleRegistry registry) {
    new ItemOverwhelmingBlinkEvents(registry);
  }

  private ItemOverwhelmingBlinkEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    actors = registry.require(BattlePositions.class);
    rules = registry.require(BattleRules.class);
    effects = registry.require(BattleParticles.class);
    registry.require(BattleReleases.class).accepted.on("item_overwhelming_blink", this::accepted);
  }

  private void accepted(Cast c, Log l, Entity unit, int target, Point at) throws IOException {
    int actor = c.slot(), source = c.source(), time = c.time();
    Point start = c.origin();
    if (rules.enabled(l.name()) && (BattleRules.blink(l.name()))) {
      // A clone has no row in the ten selected hero paths. Its own
      // launch particle supplies CP0; the destination remains the
      // observed position of exactly that handle after this packet.
      Point before = actor < 0 ? null : actors.previous[actor];
      int evidence = before == null ? 0 : 1;
      for (Particle p : effects.particles.values()) {
        if (p.age != 0
            || p.caster != source
            || p.used
            || p.origin == null
            || !p.name.equals("blink_dagger_start")) continue;

        if (before == null) before = p.origin;
        if (before.near(p.origin)) evidence |= 2;
        p.used = true;
        break;
      }
      if (before != null && start != null && before.distance(start) > 1) {

        journal.add(
            journal.moves,
            time,
            input.now,
            c.id(),
            actor,
            x(before),
            y(before),
            x(start),
            y(start),
            input.mask(unit),
            c.clickError(start),
            evidence);
      } else journal.note("blinkNoMotion");
    }
  }
}
