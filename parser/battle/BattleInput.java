package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.util.*;
import java.util.function.Supplier;
import skadistats.clarity.model.*;
import skadistats.clarity.processor.entities.*;
import skadistats.clarity.processor.resources.Resources;
import skadistats.clarity.processor.stringtables.StringTables;

/** Packet clock, full entity handles, actor slots and raw table/resource queries. */
final class BattleInput {
  private final BattleFeed game;
  private final Supplier<Entities> entities;
  private final Supplier<Resources> resources;
  private final Supplier<StringTables> tables;

  BattleInput(
      BattleFeed game,
      Supplier<Entities> entities,
      Supplier<Resources> resources,
      Supplier<StringTables> tables) {
    this.game = game;
    this.entities = entities;
    this.resources = resources;
    this.tables = tables;
  }

  void advance(int time, int tick) {
    now = time;
    packetTick = tick;
    slots.clear();
    for (int i = 0; i < game.count(); i++)
      if (game.hero(i) != null) slots.put(handle(game.hero(i)), i);
  }

  int now, packetTick;
  final Map<Integer, Integer> slots = new HashMap<>();

  Entity entity(int handle) {
    if (!good(handle)) return null;
    Entity e = entities.get().getByHandle(handle);
    return e != null && e.isExistent() ? e : null;
  }

  Entity index(int i) {
    return i > 0 && i < 16384 ? entities.get().getByIndex(i) : null;
  }

  int slot(int handle) {
    return slots.getOrDefault(handle, -1);
  }

  int slot(String hero) {
    if (hero == null) return -1;
    int result = -1;
    for (int i = 0; i < 10; i++)
      if (hero.equals(game.heroName(i))) {
        if (result >= 0) return -1;
        result = i;
      }
    return result;
  }

  // The engine class, a unit's actual definition, and its combat log name
  // live in different tables. A Lycan wolf is a generic neutral creep in
  // EntityNames, but a specific level of wolf in UnitNames.
  StringTable table(String name) {
    return tables.get().forName(name);
  }

  String definition(Entity e) {
    if (e == null) return null;
    int i = integer(n(e, "m_iUnitNameStringTableIndex"), -1);
    StringTable table = tables.get().forName("UnitNames");
    if (table == null || i < 0 || !table.hasIndex(i)) return null;
    String raw = table.getNameByIndex(i);
    return raw != null && raw.startsWith("npc_") ? keyCombat(raw) : null;
  }

  boolean sameSource(String log, Entity unit) {
    return BattleRules.sameUnit(log, game.unitName(unit))
        || BattleRules.sameUnit(log, definition(unit));
  }

  String spell(Entity e) {
    if (e == null) return null;
    String item = game.entityKey(e, "item");
    return item == null ? game.entityKey(e, "ability") : "item_" + item;
  }

  String resource(long h) {
    Resources.Entry entry = resources.get().getEntryForResourceHandle(h);
    if (entry == null) return "";
    String file = entry.getName();
    if (file == null) return "";
    file = file.substring(file.lastIndexOf('/') + 1);
    int dot = file.indexOf('.');
    return dot < 0 ? file : file.substring(0, dot);
  }

  int mask(Entity e) {
    return e == null || (e.getIndex() >>> 6) >= SHORT.length ? 0 : game.visibility(e);
  }

  int logTime(CombatLogEntry e) {
    return millis(e.getTimestamp() - game.startTime());
  }

  Entity findButton(Entity source, String k) {
    boolean item = k.startsWith("item_");
    for (int j = 0; j < (item ? 18 : 32); j++) {
      Entity button = game.reference(source, (item ? "m_hItems." : "m_vecAbilities.") + SHORT[j]);
      if (button != null && k.equals(spell(button))) return button;
    }
    return null;
  }

  // Roster attribution is separate from the actual actor. It may group
  // an ability in settings, never position or mark the selected hero.
  int ownerSlot(Entity unit) {
    int owner = slot(handle(game.reference(unit, "m_hOwnerEntity")));
    if (owner >= 0) return owner;
    int id = integer(n(unit, "m_iPlayerID"), -1), team = integer(n(unit, "m_iTeamNum"), 0);
    if (id < 0 || id >= 64 || (team != 2 && team != 3)) return -1;
    for (int i = 0; i < game.count(); i++) {
      Entity e = game.hero(i);
      if (integer(n(e, "m_iPlayerID"), -1) != id || integer(n(e, "m_iTeamNum"), 0) != team)
        continue;
      if (owner >= 0) return -1;
      owner = i;
    }
    return owner;
  }

  Packet packet() {
    return new Packet(
        now, game.previousTick(), integer(n(game.rules(), "m_pGameRules.m_nTotalPausedTicks"), -1));
  }
}
