package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.util.*;
import java.util.function.Consumer;
import skadistats.clarity.model.*;

/**
 * Read every slot on the original schedule, preserving missing handles, cooldown precision and
 * backpack order.
 */
final class ReplayEquipment {
  static final int[] COOLDOWN_ITEM_SLOTS = {0, 1, 2, 3, 4, 5, 6, 7, 8, 15, 16, 17};

  final Set<String> itemKeys = new TreeSet<>();
  private final ReplayEntities raw;
  private final ReplayProfile profile;
  private Consumer<String> firstSeen;

  ReplayEquipment(ReplayEntities raw, ReplayProfile profile) {
    this.raw = raw;
    this.profile = profile;
    firstSeen = profile::activate;
  }

  void onFirstSource(Consumer<String> observer) {
    firstSeen = Objects.requireNonNull(observer);
  }

  String itemAt(Entity hero, int slot) {
    String key = raw.entityKey(raw.reference(hero, "m_hItems." + SHORT[slot]), "item");
    if (key != null && itemKeys.add(key)) firstSeen.accept("item_" + key);
    return key;
  }

  Object[] lastSeen(int tick, Entity hero) {
    try (var timed = profile.enter("equipment.seen", 1)) {
      return a(tick, n(hero, "m_iCurrentLevel"), inventory(hero), neutralEquipment(hero));
    }
  }

  Object[] inventory(Entity hero) {
    Object[] list = new Object[9];
    for (int j = 0; j < list.length; j++) list[j] = itemAt(hero, j);
    return list;
  }

  Object[] neutralEquipment(Entity hero) {
    // Source 2 inventory: neutral artifact and its enchantment are separate item entities.
    return a(itemAt(hero, 16), itemAt(hero, 17));
  }

  List<Object[]> itemCooldowns(Entity hero) {
    // Store only positive per-entity values. These are sampled amounts, not inferred timers.
    List<Object[]> cooldowns = new ArrayList<>();
    for (int slot : COOLDOWN_ITEM_SLOTS) {
      Number cd = n(raw.reference(hero, "m_hItems." + SHORT[slot]), "m_fCooldown");
      if (cd != null && Float.isFinite(cd.floatValue()) && cd.floatValue() > 0) {
        long tenths = Math.max(1, Math.round(cd.doubleValue() * 10));
        cooldowns.add(a(slot, tenths));
      }
    }
    return cooldowns;
  }

  Object[] teleport(Entity hero) {
    return BattleProviders.dedicatedSlot(raw, hero, itemKeys, firstSeen, profile);
  }
}
