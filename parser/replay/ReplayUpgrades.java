package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;
import static io.github.fenghanyue.dotareplay.ReplayIO.*;

import java.io.*;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.processor.stringtables.*;
import skadistats.clarity.wire.dota.common.proto.DOTAModifiers.CDOTAModifierBuffTableEntry;
import skadistats.clarity.wire.dota.common.proto.DOTAModifiers.DOTA_MODIFIER_ENTRY_TYPE;

/** Count only modifiers whose parent is the selected entity. Distinguish unreadable from absent. */
final class ReplayUpgrades {
  final Object[] permanentBuffs = new Object[10];
  final String[][] aghanimUpgrades = new String[10][2];

  final List<List<Object[]>> aghChanges = changeLog();
  private final ReplayEntities entities;
  private final ReplayRoster roster;
  private final ReplayProfile profile;
  private final Map<Integer, UpgradeSource> subscribed = new HashMap<>();
  private final Map<UpgradeSource.Channel, UpgradeSource> sources =
      new EnumMap<>(UpgradeSource.Channel.class);
  private final Set<Integer> unreadableMods = new HashSet<>();
  private boolean upgradesAvailable;

  ReplayUpgrades(ReplayEntities entities, ReplayRoster roster, ReplayProfile profile) {
    this.entities = entities;
    this.roster = roster;
    this.profile = profile;
  }

  void clear() {
    sources.clear();
    subscribed.clear();
    unreadableMods.clear();
    upgradesAvailable = false;
  }

  void forget(int index) {
    UpgradeSource previous = subscribed.remove(index);
    if (previous != null) previous.remove(index);
    unreadableMods.remove(index);
  }

  void unreadable(int index) {
    unreadableMods.add(index);
  }

  void accept(int index, String key, int handle) {
    upgradesAvailable = true;
    UpgradeSource.Channel channel = BattleProviders.upgrade(key);
    if (channel == null) return;
    UpgradeSource source = sources.computeIfAbsent(channel, BattleProviders::newSource);
    try (var timed = profile.owner(source.owner(), "upgrade", 1)) {
      source.observe(index, handle);
      subscribed.put(index, source);
    }
  }

  boolean hasUpgrade(int handle, boolean scepter) {
    UpgradeSource source =
        sources.get(scepter ? UpgradeSource.Channel.SCEPTER : UpgradeSource.Channel.SHARD);
    if (source == null) return false;
    try (var timed = profile.owner(source.owner(), "hasUpgrade", 1)) {
      return source.has(handle);
    }
  }

  static String upgrade(HeroPanel panel, boolean active, Number choice) {
    if (panel == null) return active ? "active" : "none";
    return panel.upgrade(active, choice);
  }

  void trackUpgrades(int slot, int tick, Entity hero) throws IOException {
    String scepter = null, shard = null;
    if (hero != null
        && roster.heroNames[slot] != null
        && upgradesAvailable
        && unreadableMods.isEmpty()) {
      try (var timing = profile.owner(roster.heroNames[slot], "upgradePanel", 1)) {
        HeroPanel panel = roster.panel(slot);
        boolean selected = panel != null && panel.selectedUpgrade();
        int handle = hero.getHandle();
        scepter =
            upgrade(
                panel, hasUpgrade(handle, true), selected ? n(hero, "m_nScepterUpgradeID") : null);
        shard =
            upgrade(
                panel, hasUpgrade(handle, false), selected ? n(hero, "m_nShardUpgradeID") : null);
      }
    }
    List<Object[]> log = aghChanges.get(slot);
    Object[] prev = log.isEmpty() ? null : log.get(log.size() - 1);
    if (prev != null && Objects.equals(prev[1], scepter) && Objects.equals(prev[2], shard)) return;
    if (log.size() >= 8192) throw new SizeLimit();
    log.add(a(tick, scepter, shard));
  }

  // Resolve only the modifier attached to the selected hero at match end.
  // Copies on illusions, purchases, active inventory scepters and temporary
  // intelligence changes cannot establish a permanent benefit.

  static String[] upgrades(
      String hero, Map<String, Integer> effects, boolean equipped, Number scepter, Number shard) {
    HeroPanel panel = BattleProviders.panel(hero);
    return new String[] {
      upgrade(
          panel,
          equipped || BattleProviders.benefit(UpgradeSource.Channel.SCEPTER, effects),
          scepter),
      upgrade(panel, BattleProviders.benefit(UpgradeSource.Channel.SHARD, effects), shard)
    };
  }

  public void readPermanentBuffs() {
    StringTable mods = entities.table("ActiveModifiers"), names = entities.table("ModifierNames");
    if (mods == null || names == null || mods.getEntryCount() == 0) return;
    Map<Integer, Map<String, Integer>> byHero = new HashMap<>();
    Set<Integer> equippedScepters = new HashSet<>();
    for (Entity hero : roster.heroes)
      if (hero != null) byHero.put(hero.getHandle(), new TreeMap<>());
    for (int j = 0; j < mods.getEntryCount(); j++) {
      var raw = mods.getValueByIndex(j);
      if (raw == null || raw.isEmpty()) continue;
      CDOTAModifierBuffTableEntry entry;
      try {
        entry = CDOTAModifierBuffTableEntry.parseFrom(raw);
      } catch (IOException badRecord) {
        return;
      } // Do not report a broken table as zero stacks.
      if (entry.getEntryType() != DOTA_MODIFIER_ENTRY_TYPE.DOTA_MODIFIER_ENTRY_TYPE_ACTIVE)
        continue;
      Map<String, Integer> effects = byHero.get(entry.getParent());
      int id = entry.getModifierClass();
      if (effects == null || id < 0 || !names.hasIndex(id)) continue;
      String key = names.getNameByIndex(id);
      if (BattleProviders.equipped(key)) equippedScepters.add(entry.getParent());
      if (key != null) BattleProviders.permanent(effects, key, entry.getStackCount(), profile);
    }
    for (int i = 0; i < roster.heroes.length; i++)
      if (roster.heroes[i] != null) {
        Entity hero = roster.heroes[i];
        Map<String, Integer> effects = byHero.get(hero.getHandle());
        List<Object[]> rows = new ArrayList<>();
        effects.forEach((key, value) -> rows.add(a(key, value)));
        permanentBuffs[i] = rows;
        aghanimUpgrades[i] =
            upgrades(
                roster.heroNames[i],
                effects,
                equippedScepters.contains(hero.getHandle()),
                n(hero, "m_nScepterUpgradeID"),
                n(hero, "m_nShardUpgradeID"));
      }
  }
}
