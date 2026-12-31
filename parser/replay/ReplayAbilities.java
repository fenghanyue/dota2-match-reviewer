package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayExport.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.io.*;
import java.util.*;
import java.util.function.Consumer;
import skadistats.clarity.model.*;

/**
 * Read the visible ability slots once. The roster panel owns cooldown interpretation and readiness.
 */
final class ReplayAbilities {

  private final ReplayRoster roster;
  private final ReplayEntities raw;
  private final ReplayProfile profile;
  private Consumer<String> firstSeen;
  final Set<String> skillKeys = new TreeSet<>();
  final List<List<Object[]>> ultChanges = changeLog();

  ReplayAbilities(ReplayRoster roster, ReplayEntities raw, ReplayProfile profile) {
    this.roster = roster;
    this.raw = raw;
    this.profile = profile;
    firstSeen = profile::activate;
  }

  void onFirstSource(Consumer<String> observer) {
    firstSeen = Objects.requireNonNull(observer);
  }

  void trackUltimate(int slot, int tick, String state) throws IOException {
    List<Object[]> log = ultChanges.get(slot);
    if (!log.isEmpty() && Objects.equals(log.get(log.size() - 1)[1], state)) return;
    if (log.size() >= 8192) throw new SizeLimit();
    log.add(a(tick, state));
  }

  static String ultimateState(
      String key,
      Number level,
      Number cd,
      boolean indefinite,
      Number charges,
      Number restore,
      Number mana,
      Number cost) {
    HeroPanel panel = BattleProviders.panel(BattleCatalog.owner(key));
    return panel == null
        ? null
        : panel.readiness(key, level, cd, indefinite, charges, restore, mana, cost);
  }

  List<Object> abilities(Entity e, int slot, int tick) throws IOException {
    Entity ultimate = null;
    String ultimateKey = null;

    String hero = roster.heroNames[slot];
    HeroPanel panel = roster.panel(slot);
    List<Object> result = new ArrayList<>();
    for (int j = 0; j < 24; j++) {
      Entity a = raw.reference(e, "m_vecAbilities." + SHORT[j]);
      String key = raw.entityKey(a, "ability");
      if (key == null
          || key.startsWith("special_bonus")
          || key.startsWith("generic_hidden")
          || Boolean.TRUE.equals(p(a, "m_bHidden"))) continue;
      if (!key.startsWith("ability_") && !key.equals("attribute_bonus")) {
        // Prefer the dedicated button when two ultimates are exposed (Dark Willow).
        // A stolen ultimate on another button must not replace Spell Steal.
        if ((ultimate == null || j == 5)
            && hero != null
            && hero.equals(BattleCatalog.owner(key))
            && BattleCatalog.ultimate(key)) {
          ultimate = a;
          ultimateKey = key;
        }
        if (skillKeys.add(key)) firstSeen.accept(BattleCatalog.owner(key));
        Object[] row = a(key, n(a, "m_iLevel"), n(a, "m_fCooldown"));
        result.add(row);
      }
    }
    try (var timed = profile.owner(hero, "panel", result.size())) {
      Number cooldown = n(ultimate, "m_fCooldown");
      if (panel != null) cooldown = panel.reconcile(result, ultimateKey, cooldown);
      String state =
          ultimate == null || panel == null
              ? null
              : panel.readiness(
                  ultimateKey,
                  n(ultimate, "m_iLevel"),
                  cooldown,
                  Boolean.TRUE.equals(p(ultimate, "m_bInIndefiniteCooldown")),
                  n(ultimate, "m_nAbilityCurrentCharges"),
                  n(ultimate, "m_fAbilityChargeRestoreTimeRemaining"),
                  n(e, "m_flMana"),
                  n(ultimate, "m_iManaCost"));
      trackUltimate(slot, tick, state);
      return result;
    }
  }
}
