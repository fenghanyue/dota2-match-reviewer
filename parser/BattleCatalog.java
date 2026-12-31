package io.github.fenghanyue.dotareplay;

import java.util.*;

/** Read-only index built from the per-owner 7.42 manifests, once per VM. */
final class BattleCatalog {
  private static final BattleCatalog INDEX = new BattleCatalog();
  private final Map<String, String> owners = new HashMap<>(), groups = new LinkedHashMap<>();
  private final Map<String, Values> data = new HashMap<>();
  private final Set<String> active = new HashSet<>(), passive = new HashSet<>();

  private final Set<String> providers = new LinkedHashSet<>();

  private record Values(String innate, int[] radius, int[] channel) {}

  private BattleCatalog() {
    BattleProviders.load(this);
  }

  void register(String owner, String kind, String[] skills, boolean subscribes) {
    if (subscribes) providers.add(owner);
    groups.put(owner, kind);
    for (String skill : skills) owners.put(skill, owner);
  }

  void define(
      String key,
      String innate,
      int[] radius,
      int[] channel,
      boolean activeUltimate,
      boolean passiveUltimate) {
    data.put(key, new Values(innate, radius, channel));
    if (activeUltimate) active.add(key);
    if (passiveUltimate) passive.add(key);
  }

  static String owner(String key) {
    return INDEX.owners.get(key);
  }

  static Set<String> owners() {
    return Collections.unmodifiableSet(INDEX.groups.keySet());
  }

  static Set<String> providers() {
    return Collections.unmodifiableSet(INDEX.providers);
  }

  static boolean subscribes(String id) {
    return INDEX.providers.contains(id);
  }

  static boolean contains(String id) {
    return INDEX.groups.containsKey(id);
  }

  static String kind(String id) {
    return INDEX.groups.getOrDefault(id, "event");
  }

  static boolean ultimate(String key) {
    return INDEX.active.contains(key) || INDEX.passive.contains(key);
  }

  static Set<String> passiveUltimates() {
    return Collections.unmodifiableSet(INDEX.passive);
  }

  static String innateOwner(String key) {
    Values values = INDEX.data.get(key);
    return values == null ? null : values.innate;
  }

  private static int at(int[] levels, int level) {
    if (levels == null || level < 1) return 0;
    if (levels.length == 1) return levels[0];
    return level <= levels.length ? levels[level - 1] : 0;
  }

  static int radius(String key, int level) {
    Values values = INDEX.data.get(key);
    return values == null ? 0 : at(values.radius, level);
  }

  static int channel(String key, int level) {
    Values values = INDEX.data.get(key);
    return values == null ? 0 : at(values.channel, level);
  }

  static int radiusBonus(String key, Set<String> learned) {
    return BattleRules.of(key).radiusBonus(key, learned);
  }
}
