package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.io.*;
import skadistats.clarity.model.StringTable;
import skadistats.clarity.processor.stringtables.*;
import skadistats.clarity.wire.dota.common.proto.DOTAModifiers.CDOTAModifierBuffTableEntry;
import skadistats.clarity.wire.dota.common.proto.DOTAModifiers.DOTA_MODIFIER_ENTRY_TYPE;

/**
 * Decode an active modifier entry once, with the same reset and dispatch order on each platform.
 */
final class ReplayModifiers {
  // Index the active modifier table itself. A table index can be cleared or
  // reused; a parent handle can have both equipped and consumed modifiers.
  // Copy no buff state from split units or illusions to the selected hero.

  static void read(
      ReplayEntities entities,
      ReplayUpgrades upgrades,
      BattleExport battle,
      int index,
      skadistats.clarity.protobuf.ByteString raw) {
    upgrades.forget(index);
    if (raw == null || raw.isEmpty()) {
      if (battle != null) battle.modifier(index, null, null);
      return;
    }
    CDOTAModifierBuffTableEntry entry;
    try {
      entry = CDOTAModifierBuffTableEntry.parseFrom(raw);
    } catch (IOException broken) {
      upgrades.unreadable(index);
      return;
    }
    if (entry.getEntryType() != DOTA_MODIFIER_ENTRY_TYPE.DOTA_MODIFIER_ENTRY_TYPE_ACTIVE) {
      if (battle != null) battle.modifier(index, null, null);
      return;
    }
    StringTable names = entities.table("ModifierNames");
    int id = entry.getModifierClass();
    if (names == null || id < 0 || !names.hasIndex(id)) return;
    String key = names.getNameByIndex(id);
    if (key == null) return;
    if (battle != null) battle.modifier(index, key, entry);

    upgrades.accept(index, key, entry.getParent());
  }
}
