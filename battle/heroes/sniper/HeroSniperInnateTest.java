package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.ReplayFields.*;

import java.util.*;
import skadistats.clarity.wire.dota.common.proto.DOTAModifiers.CDOTAModifierBuffTableEntry;

/** Verify Sniper's own hidden ability, including initial stacks and handle reuse. */
final class HeroSniperInnateTest {
  static final String ABILITY = "sniper_keen_scope", MODIFIER = "modifier_sniper_keen_scope";

  public static void main(String[] args) throws Exception {
    var p = new ReplayPackets();
    p.table("EntityNames", "npc_dota_hero_sniper", ABILITY);
    var input = new BattleTestFeed(ReplayProfile.OFF, p.raw);
    var hero = p.unit(31, 0);
    var button = p.unit(32, 1).with("m_bHidden", true).with("m_iLevel", 1);
    int actor = hero.getHandle(), handle = button.getHandle();
    String field = "m_vecAbilities." + SHORT[4];
    hero.with(field, handle);
    input.roster.heroes[2] = hero;
    input.roster.heroNames[2] = "sniper";
    Map<Integer, Integer> slots = Map.of(actor, 2);
    var e =
        CDOTAModifierBuffTableEntry.newBuilder()
            .setParent(actor)
            .setCaster(actor)
            .setAbility(handle)
            .setSerialNum(5)
            .setStackCount(2)
            .buildPartial();
    var innate = new BattleInnates();
    // The final value in the initial packet wins. Matching updates do not split the interval.
    innate.update(1, MODIFIER, e.toBuilder().setStackCount(1).buildPartial());
    innate.update(1, MODIFIER, e);
    innate.tick(input.feed, p.lookup, slots, Set.of(), 0);
    innate.update(1, MODIFIER, e);
    innate.tick(input.feed, p.lookup, slots, Set.of(), 30);
    innate.update(1, MODIFIER, e.toBuilder().setStackCount(4).buildPartial());
    innate.tick(input.feed, p.lookup, slots, Set.of(), 31);
    innate.tick(input.feed, p.lookup, slots, Set.of(handle), 97);
    // Same table index, other serial. A new observation follows the reset.
    var next = e.toBuilder().setSerialNum(19).buildPartial();
    innate.update(1, MODIFIER, next);
    innate.tick(input.feed, p.lookup, slots, Set.of(), 100);
    innate.reset();
    innate.tick(input.feed, p.lookup, slots, Set.of(), 125);
    innate.update(1, MODIFIER, next);
    innate.tick(input.feed, p.lookup, slots, Set.of(), 145);
    innate.update(2, MODIFIER, e);
    innate.tick(input.feed, p.lookup, slots, Set.of(), 150);
    assert innate
        .finish(150)
        .equals(
            List.of(
                new BattleInnates.Span(0, 31, 2, actor, handle, ABILITY, MODIFIER, 5, 2),
                new BattleInnates.Span(31, 97, 2, actor, handle, ABILITY, MODIFIER, 5, 4),
                new BattleInnates.Span(100, 125, 2, actor, handle, ABILITY, MODIFIER, 19, 2),
                new BattleInnates.Span(145, 150, 2, actor, handle, ABILITY, MODIFIER, 19, 2)));
    var invalid = new BattleInnates();
    invalid.update(1, MODIFIER, e.toBuilder().setCaster(actor + 16384).buildPartial());
    invalid.update(2, MODIFIER, e.toBuilder().clearSerialNum().buildPartial());
    invalid.update(3, MODIFIER, e.toBuilder().setAbility(16777215).buildPartial());
    invalid.update(4, MODIFIER, e.toBuilder().setParent(actor + 16384).buildPartial());
    invalid.update(5, MODIFIER, e);
    invalid.update(5, null, null);
    invalid.tick(input.feed, p.lookup, slots, Set.of(), 0);
    button.with("m_bHidden", false);
    invalid.update(1, MODIFIER, e);
    invalid.tick(input.feed, p.lookup, slots, Set.of(), 1);
    button.with("m_bHidden", true).with("m_iLevel", 0);
    invalid.update(1, MODIFIER, e);
    invalid.tick(input.feed, p.lookup, slots, Set.of(), 2);
    button.with("m_iLevel", 1);
    hero.with(field, handle + 16384);
    invalid.update(1, MODIFIER, e);
    invalid.tick(input.feed, p.lookup, slots, Set.of(), 3);
    hero.with(field, handle);
    input.roster.heroNames[2] = "other";
    invalid.update(1, MODIFIER, e);
    invalid.tick(input.feed, p.lookup, slots, Set.of(), 4);
    assert invalid.finish(5).isEmpty();
    System.out.println("OK Sniper Keen Scope initial status, exact handle and stack boundaries");
  }
}
