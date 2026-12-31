package io.github.fenghanyue.dotareplay;

import java.lang.reflect.Proxy;
import java.util.*;
import skadistats.clarity.model.*;
import skadistats.clarity.processor.entities.Entities;
import skadistats.clarity.processor.stringtables.StringTables;
import skadistats.clarity.protobuf.ByteString;
import skadistats.clarity.wire.dota.common.proto.DOTACombatLog.DOTA_COMBATLOG_TYPES;
import skadistats.clarity.wire.dota.common.proto.DOTAModifiers.CDOTAModifierBuffTableEntry;
import skadistats.clarity.wire.dota.common.proto.DOTAModifiers.DOTA_MODIFIER_ENTRY_TYPE;

/** Minimal Clarity property and log inputs. An unconfigured getter is a test failure. */
final class ReplayPackets {
  final Map<Integer, Entity> entities = new HashMap<>();
  final Map<String, StringTable> tables = new HashMap<>();
  final Entities lookup =
      new Entities() {
        @Override
        public Entity getByIndex(int index) {
          for (var unit : entities.values())
            if (unit.getIndex() == index && unit.isExistent()) return unit;
          return null;
        }

        @Override
        public Entity getByHandle(int handle) {
          return entities.get(handle);
        }
      };
  final StringTables strings =
      new StringTables() {
        @Override
        public StringTable forName(String name) {
          return tables.get(name);
        }
      };
  final ReplayEntities raw = new ReplayEntities(() -> lookup, () -> strings);

  void table(String name, String... entries) {
    var table = new StringTable(name, 256, false, 0, 0, 0, false);
    for (String entry : entries) table.addEntry(entry, ByteString.EMPTY);
    tables.put(name, table);
  }

  RawEntity unit(int index, int name) {
    var unit = new RawEntity(index).with("m_pEntity.m_nameStringTableIndex", name);
    unit.setExistent(true);
    entities.put(unit.getHandle(), unit);
    return unit;
  }

  static ByteString modifier(int parent, int id, int stacks) {
    return CDOTAModifierBuffTableEntry.newBuilder()
        .setEntryType(DOTA_MODIFIER_ENTRY_TYPE.DOTA_MODIFIER_ENTRY_TYPE_ACTIVE)
        .setParent(parent)
        .setModifierClass(id)
        .setStackCount(stacks)
        .buildPartial()
        .toByteString();
  }

  void active(ByteString... entries) {
    var table = new StringTable("ActiveModifiers", 256, false, 0, 0, 0, false);
    for (int index = 0; index < entries.length; index++)
      table.addEntry(Integer.toString(index), entries[index]);
    tables.put("ActiveModifiers", table);
  }

  static CombatLogEntry log(String type, float time, Map<String, Object> fields) {
    return (CombatLogEntry)
        Proxy.newProxyInstance(
            ReplayPackets.class.getClassLoader(),
            new Class<?>[] {CombatLogEntry.class},
            (self, method, args) -> {
              String name = method.getName();
              if (name.equals("hasType") || name.equals("hasTimestamp")) return true;
              if (name.equals("getTimestamp")) return time;
              if (name.equals("getType"))
                return DOTA_COMBATLOG_TYPES.valueOf("DOTA_COMBATLOG_" + type);
              if (name.startsWith("has")) return fields.containsKey(name.substring(3));
              if (name.startsWith("is")) return fields.getOrDefault(name.substring(2), false);
              if (name.startsWith("get") && fields.containsKey(name.substring(3)))
                return fields.get(name.substring(3));
              throw new AssertionError("Unspecified log field " + name);
            });
  }
}
