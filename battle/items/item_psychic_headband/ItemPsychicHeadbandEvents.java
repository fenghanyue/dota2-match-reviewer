package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.io.IOException;
import skadistats.clarity.model.*;

/** Match-local evidence and event handlers for item_psychic_headband. */
final class ItemPsychicHeadbandEvents {
  private final BattleInput input;
  private final BattleJournal journal;
  private final BattlePositions actors;
  private final BattleStatusInput tablesIn;
  private final BattleFeed game;
  private final BattleRules rules;
  private final BattleMotionIndex forceIndex;

  static void install(BattleRegistry registry) {
    new ItemPsychicHeadbandEvents(registry);
  }

  private ItemPsychicHeadbandEvents(BattleRegistry registry) {
    input = registry.require(BattleInput.class);
    journal = registry.require(BattleJournal.class);
    actors = registry.require(BattlePositions.class);
    tablesIn = registry.require(BattleStatusInput.class);
    game = registry.require(BattleFeed.class);
    rules = registry.require(BattleRules.class);
    forceIndex = registry.require(BattleMotionIndex.class);
    registry.require(BattleModifierEvents.class).move.on("item_psychic_headband", this::move);
    registry.require(BattleControllerEvents.class).ended.on("item_psychic_headband", this::ended);
  }

  private void move(Modifier m, int tick, int j, Cast c) throws IOException {
    if (c.source() != m.caster() || m.isAura() || !rules.enabled(c.key())) return;
    boolean push =
        BattleRules.push(c.key())
            && input.now - c.time() < 300
            && (c.target() == m.parent() || c.source() == m.parent())
            && BattleRules.motion(m.name());
    Point startPos = actors.previous[j];
    if ((push) && startPos != null) {
      Point origin = startPos, requested = null;
      forceIndex.forced.put(
          m.serial(), new Motion(c, j, c.time(), origin, input.mask(game.hero(j)), requested));
    }
  }

  private boolean ended(int serial, Motion m, int tick) throws IOException {
    boolean ended = tablesIn.endedMods.contains(serial);
    int end = input.now;
    if (!ended && input.now - m.start() < 6000) return false;
    Entity hero = game.hero(m.target());
    Point p = position(hero);
    if (p == null || m.from().distance(p) < 1 || !tablesIn.endedMods.contains(serial)) return true;
    journal.add(
        journal.moves,
        m.start(),
        input.now,
        m.cast().id(),
        m.target(),
        x(m.from()),
        y(m.from()),
        x(p),
        y(p),
        m.visibility() & input.mask(hero));
    return true;
  }
}
