package io.github.fenghanyue.dotareplay;

import static io.github.fenghanyue.dotareplay.BattleEvidence.*;
import static io.github.fenghanyue.dotareplay.BattleOwnerTest.*;
import static io.github.fenghanyue.dotareplay.ReplayPackets.log;

import java.util.*;

/** Test subscribers capture raw evidence. No production owner is asked to fabricate a spell. */
final class BattleCombatPacketsTest {
  public static void main(String[] args) throws Exception {
    var data = new BattleTestFeed();
    var calls = new ArrayList<String>();
    var hits = new ArrayList<Log>();
    var registry =
        new BattleRegistry(
            ReplayProfile.OFF,
            (id, ports) -> {
              calls.add("install " + id);
              ports
                  .require(BattleReleases.class)
                  .register(
                      id,
                      (record, at) -> calls.add(record.name() + "@" + at),
                      (order, count, queued) -> false);
              ports.require(BattleHitEvents.class).observed.on(id, hits::add);
            });
    var decoder = new BattleExport(data.feed, "dota_v7055", registry);
    var raw = registry.require(BattleCombatLog.class);
    var events = registry.require(BattleLogEvents.class);
    var packets = registry.require(BattleCombatPackets.class);
    var input = registry.require(BattleInput.class);
    var old = data.clock;
    events.combat.on(
        "probe",
        1,
        (t, e, type, actor, target, key, realActor, realTarget) ->
            calls.add("raw " + type + " " + key),
        "damage",
        "item");
    events.contactsBegin.on("probe", 0, () -> calls.add("start"));
    events.contactsEnd.on("probe", 0, () -> calls.add("end"));
    Map<String, Object> fields = Map.of("Value", 1, "AbilityLevel", 2);
    decoder.combat(
        14, log("ABILITY", 99f, fields), "ability", ROSTER, "target", FOREIGN_A, true, true);
    decoder.combat(
        15, log("ABILITY", 99.875f, fields), "ability", ROSTER, "target", FOREIGN_A, true, true);
    decoder.combat(
        15, log("ABILITY", 100.125f, fields), "ability", ROSTER, "target", FOREIGN_B, true, true);
    decoder.combat(
        15, log("ITEM", 100.25f, fields), "item", ROSTER, "target", ITEM_KEY, true, true);
    assert raw.opening.size() == 3
        && raw.logs.isEmpty()
        && registry.active(FOREIGN)
        && registry.active(ITEM);
    assert !registry.active(ROSTER);
    assert calls.equals(List.of("install " + FOREIGN, "install " + ITEM, "raw item " + ITEM_KEY))
        : calls;
    calls.clear();
    old.startTick = 15;
    old.startTime = 100;
    old.active = true;
    input.advance(0, 15);
    packets.recordLogs();
    assert calls.equals(List.of("start", FOREIGN_B + "@125", ITEM_KEY + "@250", "end")) : calls;
    assert raw.opening.isEmpty() && raw.logs.isEmpty();
    calls.clear();
    var hit = new HashMap<String, Object>(fields);
    hit.put("DamageSourceName", "npc_dota_hero_" + ROSTER);
    hit.put("InflictorIsStolenAbility", true);
    hit.put("AttackerIllusion", true);
    hit.put("VisibleRadiant", false);
    hit.put("VisibleDire", true);
    hit.put("SpellGeneratedAttack", true);
    hit.put("DamageCategory", 2);
    decoder.combat(
        17,
        log("DAMAGE", 100.5f, hit),
        "damage",
        "npc_dota_carrier",
        "target",
        FOREIGN_A,
        false,
        true);
    assert raw.logs.size() == 1 && hits.isEmpty();
    packets.recordLogs();
    assert hits.equals(
            List.of(
                new Log(
                    500,
                    17,
                    "damage",
                    "npc_dota_carrier",
                    "target",
                    FOREIGN_A,
                    2,
                    14,
                    545,
                    false,
                    true,
                    1,
                    2,
                    ROSTER)))
        : hits;
    assert calls.equals(List.of("raw damage " + FOREIGN_A, "start", "end"));
    calls.clear();
    old.active = false;
    old.endTick = 18;
    old.endTime = 101;
    decoder.combat(
        18,
        log("DAMAGE", 101f, hit),
        "damage",
        "npc_dota_carrier",
        "target",
        FOREIGN_A,
        false,
        true);
    decoder.combat(
        18,
        log("DAMAGE", 101.001f, hit),
        "damage",
        "npc_dota_carrier",
        "target",
        FOREIGN_A,
        false,
        true);
    decoder.combat(
        19,
        log("DAMAGE", 101f, hit),
        "damage",
        "npc_dota_carrier",
        "target",
        FOREIGN_A,
        false,
        true);
    assert hits.size() == 2 && hits.get(1).time() == 1000 && raw.logs.isEmpty();
    assert calls.equals(List.of("raw damage " + FOREIGN_A, "start", "end"));
    var recent = registry.require(BattleCastIndex.class).recent;
    var markers = registry.require(BattleMarkers.class);
    recent.add(
        new Cast(31, 1000, 18, FOREIGN_A, 1, 100, 200, 300, 2, 14, 545, null, 0, null, null));
    markers.flashes.add(31);
    input.advance(11000, 400);
    packets.trim(400);
    assert recent.size() == 1 && markers.flashes.contains(31);
    input.advance(11001, 401);
    packets.trim(401);
    assert recent.isEmpty() && markers.flashes.isEmpty();
    System.out.println(
        "OK opening packet, order, subscriptions, foreign actors, source owner, end tick and exact"
            + " retention");
  }
}
