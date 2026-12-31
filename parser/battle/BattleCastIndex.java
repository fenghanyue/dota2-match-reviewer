package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;

import java.util.*;

/** Index of observed releases by handle and time, and per-handle talent evidence. */
final class BattleCastIndex {
  private final BattleInput input;
  private final BattleFeed game;

  BattleCastIndex(BattleInput input, BattleFeed game) {
    this.input = input;
    this.game = game;
  }

  final Deque<Cast> recent = new ArrayDeque<>();
  final Map<Integer, Cast> byAbility = new HashMap<>();

  Cast closest(String k, int source, int ability, int window) {
    Cast best = null;
    for (Iterator<Cast> it = recent.descendingIterator(); it.hasNext(); ) {
      Cast c = it.next();
      if (input.now - c.time() > window
          || !c.key().equals(k)
          || (good(source) && source != c.source())
          || (good(ability) && good(c.ability()) && ability != c.ability())) continue;
      if (best != null && best.time() == c.time()) return null;
      if (best == null || c.time() > best.time()) best = c;
    }
    return best;
  }

  final Map<Integer, Set<String>> talents = new HashMap<>();

  void talent(int slot, String skill) {
    if (!skill.startsWith("special_bonus_")) return;
    int source = handle(game.hero(slot));
    if (good(source)) talents.computeIfAbsent(source, h -> new HashSet<>()).add(skill);
  }
}
