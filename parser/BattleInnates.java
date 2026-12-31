package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayExport.*;
import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.util.*;
import skadistats.clarity.model.Entity;
import skadistats.clarity.processor.entities.Entities;
import skadistats.clarity.wire.dota.common.proto.DOTAModifiers.CDOTAModifierBuffTableEntry;

/**
 * Self modifiers of hidden innate abilities. These are observations of a status and its counter,
 * never extra casts or proof of damage.
 */
final class BattleInnates {
  private record Signal(String name, int hero, int caster, int handle, int serial, int count) {}

  private record Active(int start, int slot, String key, Signal signal) {}

  record Span(
      int start,
      int end,
      int slot,
      int hero,
      int handle,
      String key,
      String modifier,
      int serial,
      int count) {}

  private final Map<Integer, Signal> pending = new LinkedHashMap<>();
  private final Map<Integer, Active> active = new LinkedHashMap<>();
  private final List<Span> spans = new ArrayList<>();

  // Keep the final table value in each packet, including modifiers that
  // already exist when the game clock starts. An index can be reused.
  void update(int index, String name, CDOTAModifierBuffTableEntry e) {
    if (e != null
        && name != null
        && e.hasSerialNum()
        && e.hasAbility()
        && e.getAbility() > 0
        && e.getAbility() < 16777215) {
      pending.put(
          index,
          new Signal(
              name,
              e.getParent(),
              e.getCaster(),
              e.getAbility(),
              e.getSerialNum(),
              e.getStackCount()));
    } else if (active.containsKey(index)) pending.put(index, null);
    else pending.remove(index);
  }

  void reset() {
    pending.clear();
    for (int index : active.keySet()) pending.put(index, null);
  }

  // Membership in the hero's ability array is checked independently of
  // the modifier. The same hero name on an illusion is insufficient.
  private static String identify(BattleFeed game, Entities entities, int slot, Signal signal) {
    Entity hero = game.hero(slot), button = entities.getByHandle(signal.handle);
    if (button == null || !button.isExistent()) return null;
    String key = game.entityKey(button, "ability");
    String owner = BattleCatalog.innateOwner(key);
    if (owner == null || !owner.equals(game.heroName(slot))) return null;
    try (var timed = game.profile.owner(owner, "innate", 1)) {
      return BattleProviders.definition(owner)
              .innate(hero, button, key, signal.caster, signal.handle, signal.name)
          ? key
          : null;
    }
  }

  private void close(Active a, int now) throws SizeLimit {
    if (a.start >= now) return;
    if (spans.size() >= 350000) throw new SizeLimit();
    Signal s = a.signal;
    spans.add(new Span(a.start, now, a.slot, s.hero, s.handle, a.key, s.name, s.serial, s.count));
  }

  void tick(
      BattleFeed game,
      Entities entities,
      Map<Integer, Integer> slots,
      Set<Integer> deleted,
      int now)
      throws SizeLimit {
    if (!deleted.isEmpty()) {
      for (var row : active.entrySet()) {
        Signal s = row.getValue().signal;
        if (deleted.contains(s.hero) || deleted.contains(s.handle))
          pending.putIfAbsent(row.getKey(), null);
      }
    }
    for (var row : pending.entrySet()) {
      int index = row.getKey();
      Signal s = row.getValue();
      if (s != null && (deleted.contains(s.hero) || deleted.contains(s.handle))) s = null;
      Active a = active.get(index);
      if (a != null) {
        if (a.signal.equals(s)) continue;
        close(a, now);
        active.remove(index);
      }
      if (s == null) continue;
      Integer slot = slots.get(s.hero);
      if (slot == null) continue;
      String key = identify(game, entities, slot, s);
      if (key != null) active.put(index, new Active(now, slot, key, s));
    }
    pending.clear();
  }

  List<Span> finish(int until) throws SizeLimit {
    for (Active a : active.values()) close(a, until);
    spans.removeIf(s -> s.start >= until);
    spans.sort(
        Comparator.comparingInt(Span::start)
            .thenComparingInt(Span::slot)
            .thenComparingInt(Span::serial)
            .thenComparing(Span::modifier));
    return spans;
  }
}
