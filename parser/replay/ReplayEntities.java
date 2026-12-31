package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.util.*;
import java.util.function.Supplier;
import skadistats.clarity.model.*;
import skadistats.clarity.processor.entities.*;
import skadistats.clarity.processor.stringtables.*;

/** Resolve handles against the current Clarity snapshot, including serial numbers. */
final class ReplayEntities {
  Entity resource, radiant, dire, rules;

  private final Supplier<Entities> entities;
  private final Supplier<StringTables> tables;

  ReplayEntities(Supplier<Entities> entities, Supplier<StringTables> tables) {
    this.entities = entities;
    this.tables = tables;
  }

  Entity byHandle(int handle) {
    return entities.get().getByHandle(handle);
  }

  StringTable table(String name) {
    return tables.get().forName(name);
  }

  Entity reference(Entity e, String key) {
    Number h = n(e, key);
    if (h == null || h.intValue() == 16777215) return null;
    var r = byHandle(h.intValue());
    return r != null && r.isExistent() ? r : null;
  }

  String entityKey(Entity e, String type) {
    if (e == null) return null;
    StringTable names = table("EntityNames");
    for (String prop :
        new String[] {
          "m_pEntity.m_nameStringTableIndex",
          "m_pEntity.m_nameStringableIndex",
          "m_iUnitNameStringTableIndex"
        }) {
      Number ix = n(e, prop);
      if (ix != null && names != null && names.hasIndex(ix.intValue())) {
        String value = names.getNameByIndex(ix.intValue());
        if (value == null) continue;
        if (type.equals("raw") && value.startsWith("npc_")) return keyCombat(value);
        if (type.equals("hero") && value.startsWith("npc_dota_hero_"))
          return safe(value.substring(14));
        if (type.equals("item") && value.startsWith("item_")) return safe(value.substring(5));
        if (type.equals("ability")
            && !value.startsWith("npc_")
            && !value.startsWith("item_")
            && value.contains("_")) return safe(value);
        if (type.equals("unit")
            && value.startsWith("npc_")
            && (value.contains("_tower") || value.contains("fountain"))) return safe(value);
      }
    }
    String base = name(e);
    if (type.equals("hero") && base.startsWith("CDOTA_Unit_Hero_")) {
      String key = base.substring(16).toLowerCase(Locale.ROOT);
      return BattleProviders.entityName(key);
    }
    return null;
  }

  String unitName(Entity e) {
    return entityKey(e, "raw");
  }

  void created(Entity e, ReplayBuildings buildings) {
    String s = name(e);
    switch (s) {
      case "CDOTAGamerulesProxy":
      case "CDOTA_GamerulesProxy":
        rules = e;
        break;
      case "CDOTA_PlayerResource":
        resource = e;
        break;
      case "CDOTA_DataRadiant":
      case "CDOTADataRadiant":
        radiant = e;
        break;
      case "CDOTA_DataDire":
      case "CDOTADataDire":
        dire = e;
        break;

      default:
        buildings.created(e, s);
    }
  }

  Entity td(int team) {
    return team == 2 ? radiant : team == 3 ? dire : null;
  }
}
