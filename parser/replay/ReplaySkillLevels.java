package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayExport.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.io.*;
import java.util.*;
import skadistats.clarity.model.*;

/** Observe changes by entity handle; pay for learnt ranks with actual spent points. */
final class ReplaySkillLevels {
  private final Set<Integer> changedAbilities = new HashSet<>();
  private final Map<DTClass, FieldPath> levelFields = new IdentityHashMap<>();
  private final int[] spentPoints = new int[10];
  private final int[] attributeLevels = new int[10];

  final List<Object[]> skillUpgrades = new ArrayList<>();
  private final ReplayEntities raw;
  private final ReplayClock clock;
  private BattleExport battle;

  ReplaySkillLevels(ReplayEntities raw, ReplayClock clock) {
    this.raw = raw;
    this.clock = clock;
  }

  void attach(BattleExport battle) {
    this.battle = battle;
  }

  // Track upgrades on the ability entity itself. Existing entities change slots
  // when invoking or stealing a spell. A slot transition alone proves nothing.
  public void abilityChanged(Entity e, FieldPath[] fields, int count) {
    // m_iLevel is a scalar, stable for this class throughout this replay.
    FieldPath level =
        levelFields.computeIfAbsent(e.getDtClass(), k -> e.getFieldPathForName("m_iLevel"));
    if (level == null) return;
    for (int j = 0; j < count; j++)
      if (level.equals(fields[j])) {
        changedAbilities.add(e.getHandle());
        break;
      }
  }

  void trackSkills(int tick) throws IOException {
    if (changedAbilities.isEmpty()) return;
    for (int i = 0; i < 10; i++) {
      Entity hero =
          raw.reference(raw.resource, "m_vecPlayerTeamData." + SHORT[i] + ".m_hSelectedHero");
      if (hero == null) continue;
      int total = integer(n(hero, "m_iTotalAbilityPoints"), -1),
          left = integer(n(hero, "m_iAbilityPoints"), -1);
      int spent = total >= left && left >= 0 ? total - left : 0;
      int used = spent - spentPoints[i];
      spentPoints[i] = spent;
      Map<String, Integer> paid = new LinkedHashMap<>();
      for (int j = 0; j < 32; j++) {
        Number handle = n(hero, "m_vecAbilities." + SHORT[j]);
        if (handle == null || !changedAbilities.contains(handle.intValue())) continue;
        Entity spell = raw.byHandle(handle.intValue());
        String key = raw.entityKey(spell, "ability");
        int level = integer(n(spell, "m_iLevel"), 0);
        if (key == null
            || level < 1
            || key.startsWith("ability_")
            || key.startsWith("generic_hidden")) continue;
        // Talents have separate picks. Attributes, like normal skills, use points.
        boolean bonus = key.startsWith("special_bonus_");
        if (bonus && !key.equals("special_bonus_attributes")) recordSkill(tick, i, key, level);
        else if (used > 0 && (bonus || !Boolean.TRUE.equals(p(spell, "m_bHidden"))))
          paid.put(key, level);
      }
      // Linked release/cancel buttons can level on the same tick as their parent.
      paid.keySet()
          .removeIf(
              k -> k.endsWith("_release") && paid.containsKey(k.substring(0, k.length() - 8)));
      if (paid.size() <= used)
        for (var entry : paid.entrySet()) {
          int level = entry.getValue();
          // One packet can spend two points on attributes. Both ranks share the
          // packet time only when the independent spent-point change agrees.
          if (entry.getKey().equals("special_bonus_attributes")) {
            if (paid.size() == 1 && used > 1 && used <= 7 && attributeLevels[i] + used == level)
              for (int rank = attributeLevels[i] + 1; rank < level; rank++)
                recordSkill(tick, i, entry.getKey(), rank);
            attributeLevels[i] = level;
          }
          recordSkill(tick, i, entry.getKey(), level);
        }
    }
    changedAbilities.clear();
  }

  private void recordSkill(int tick, int slot, String key, int level) throws IOException {
    if (battle != null) battle.talent(slot, key);
    if (skillUpgrades.size() >= 4096) throw new SizeLimit();
    skillUpgrades.add(
        a(
            tick,
            clock.startTick < 0 ? null : Math.round(clock.estimatedClock * 1000) / 1000d,
            slot,
            key,
            level));
  }

  void finish() {
    // Pregame ability changes occurred before we knew the match's start tick.
    for (Object[] row : skillUpgrades)
      if (row[1] == null)
        row[1] = Math.round(((Integer) row[0] - clock.startTick) * clock.tickMs) / 1000d;
  }
}
