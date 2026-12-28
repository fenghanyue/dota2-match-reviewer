"""Validate the test match export and post-match records against match 9165034472."""
from collections import Counter
import json
import math
from pathlib import Path
import re
import sys

# The test match must still be importable through Android.
root = Path(__file__).resolve().parents[1]
android_limits = root / "android/src/io/github/fenghanyue/dotareplay/ReplaySource.java"
limit_mib = int(re.search(r"MAX_REPLAY_JSON_MIB\s*=\s*(\d+);", android_limits.read_text())[1])
actual = Path(sys.argv[1]).stat().st_size
assert actual <= limit_mib * 1024 * 1024, f"Test replay export exceeds Android's {limit_mib} MiB import limit: {actual} bytes"

with open(sys.argv[1], encoding="utf-8") as source:
    replay = json.load(source)
assert replay["schema"] == 1 and replay["id"] == "9165034472"
assert replay["mapBuild"] in {f"dota_v705{i}" for i in range(3, 8)}, "missing supported DEM header build"
assert replay["winner"] == 3 and replay["scores"] == [43, 55]
assert abs(replay["duration"] - 2734.267) < 0.05
assert replay["heroNames"] == ["invoker", "windrunner", "juggernaut", "techies",
    "dragon_knight", "faceless_void", "legion_commander", "sniper", "shadow_demon", "zuus"]
ids = replay["steamIds"]
assert len(ids) == len(set(ids)) == len(replay["heroNames"])
assert all(isinstance(value, str) and re.fullmatch("[0-9]{17}", value)
           and 0 < int(value) - 76561197960265728 < 0xffffffff for value in ids)
assert len(replay["playerNames"]) == 10
assert all(isinstance(s, str) and s.strip() and len(s.encode("utf-16-le")) <= 256
           and not re.search(r"[\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]", s)
           for s in replay["playerNames"])
assert replay["teamTags"] == [None, None] and replay["leagueId"] is None
assert replay["kda"] == [row[1:4] for row in replay["summary"]]
print("OK player identities, team metadata and KDA")
units = replay["creeps"]
assert units["version"] == 1 and len(units["names"]) == len(set(units["names"]))
assert Counter(r[2] for r in units["tracks"]) == dict(enumerate([1680, 684, 360, 72, 1003, 143, 2, 1]))
assert all(0 <= r[5] < r[4] <= round(replay["duration"] * 1000) + 1 for r in units["tracks"])
print("OK lane and neutral lifetimes, including Roshan and Tormentor")
frames = replay["frames"]
# Decode the compact transport independently of the WebView. A full row is
# a new baseline. Repeated rows must never be mutated by a later patch.
if "frameDeltas" in replay:
    assert replay["frameDeltas"] == 1, "unsupported frame encoding"
    for column in (2, 3):
        previous = []
        for frame in frames:
            rows = frame[column]
            for slot, row in enumerate(rows):
                if row == 0:
                    assert slot < len(previous) and previous[slot]
                    rows[slot] = previous[slot]
                elif row and row[0] < 0:
                    assert slot < len(previous) and previous[slot]
                    current = previous[slot].copy()
                    mask = -row[0]
                    assert isinstance(mask, int) and mask < 1 << len(current)
                    bits = [i for i in range(len(current)) if mask & (1 << i)]
                    assert len(bits) == len(row) - 1
                    for i, value in zip(bits, row[1:]):
                        current[i] = value
                    rows[slot] = current
            previous = rows
events = replay["events"]
assert len(frames) >= 8000 and len(events) >= 24000 and len(replay["towers"]) == 22
assert all(a[0] < b[0] and a[1] <= b[1] for a, b in zip(frames, frames[1:]))
assert all(a[0] <= b[0] and a[1] <= b[1] for a, b in zip(events, events[1:]))
assert all(len(frame[2]) == 10 for frame in frames)
assert all(hero is not None and all(x is not None for x in hero[:8]) for f in frames for hero in f[2])
# The hero landing the kill is different from the hero picking up each Aegis.
assert replay["objectives"] == [
    [62252, 1843.7, "roshan", 2, 2],
    [62610, 1855.667, "aegis", 4, "pickup"],
    [85462, 2617.4, "roshan", 4, 2],
    [85532, 2619.734, "aegis", 2, "pickup"],
    [88192, 2708.4, "barracks", 7, "npc_dota_goodguys_melee_rax_mid"],
    [88198, 2708.6, "barracks", 6, "npc_dota_goodguys_range_rax_mid"],
]
for tick, _, kind, slot, _ in replay["objectives"]:
    if kind == "aegis":
        possession = next(f[0] for f in frames if "aegis" in f[2][slot][8])
        assert tick <= possession < tick + 15
expected_buffs = [[["aghanims_shard", 1]] if i in (0, 4, 5, 8) else [] for i in range(10)]
expected_buffs[6] = [["duel_damage", 290]]
assert replay["permanentBuffs"] == expected_buffs
assert "ultimate_scepter" in replay["summary"][4][12]  # carried, not consumed
# Invoker selects Wex at tick 79452. Two later EMP pulls independently
# verify the selection. Four Shards and five held Scepters are active.
assert replay["aghanimUpgrades"] == [
    ["none", "wex"], ["none", "none"], ["none", "none"], ["active", "none"], ["active", "active"],
    ["none", "active"], ["none", "none"], ["active", "none"], ["active", "active"], ["active", "none"]
]
assert [e[0] for e in events if e[2:6] == ["modifier_add", "invoker", "sniper", "modifier_invoker_emp_pull"]] == [82568, 83246]
assert [i for i, row in enumerate(replay["summary"]) if "ultimate_scepter" in row[12][:6]] == [3, 4, 7, 8, 9]
print("OK five equipped Scepters, four Shards and Invoker Wex EMP pulls")

# Use changes at or before the relevant tick. A team can lose vision between frames.
def state_at(changes, tick):
    return next(row[1:] for row in reversed(changes) if row[0] <= tick)


agh = replay["aghChanges"]
ult = replay["ultChanges"]
assert len(agh) == len(ult) == 10
for changes in agh + ult:
    assert changes[0][0] == replay["startTick"] and changes[-1][0] <= replay["endTick"]
    assert all(a[0] < b[0] and a[1:] != b[1:] for a, b in zip(changes, changes[1:]))
assert all(row[0][1:] == ["none", "none"] for row in agh)
assert [row[-1][1:] for row in agh] == replay["aghanimUpgrades"]
assert agh[0][1:] == [[79452, "none", "wex"]]
assert agh[9][1:] == [[47986, "active", "none"], [84176, "none", "none"], [84824, "active", "none"]]
for tick, slot, side, seen, now in [
    (79455, 0, 1, ["none", "none"], ["none", "wex"]),
    (39330, 7, 0, ["none", "none"], ["active", "none"]),
    (84180, 9, 0, ["active", "none"], ["none", "none"]),
]:
    hero = next(f[2][slot] for f in frames if f[0] == tick)
    assert state_at(agh[slot], hero[18][side][0]) == seen
    assert state_at(agh[slot], tick) == now
assert all(state in {"ready", "unlearned", "mana", "cooldown"} for rows in ult for _, state in rows)
assert ult[2][:5] == [[6940, "unlearned"], [21300, "ready"], [22058, "cooldown"],
                      [25665, "ready"], [25860, "mana"]]
# Techies has zero charges even though the short cast cooldown has ended.
assert ["techies_land_mines", 1, 0] in next(f[2][3][9] for f in frames if f[0] == 22470)
assert state_at(ult[3], 22470) == ["cooldown"]
print("OK sparse ultimate states and both teams' last-visible Scepter and Shard changes")

assert any(e[2] == "modifier_stack_event" and e[4:7] == [
    "legion_commander", "modifier_legion_commander_duel_damage_boost", 290] for e in events)
print("OK Roshan kills, Aegis pickups, barracks, Shards and Duel bonus")
kill = next(x for x in events if x[0] == 19058 and x[2] == "death")
assert kill[3:7] == ["zuus", "windrunner", "zuus_lightning_bolt", 154]
assert abs(kill[1] - 403.9) < 0.05
assert any(e[0] == 7074 and e[2:6] == ["modifier_add", "legion_commander", "windrunner",
    "modifier_legion_commander_intimidate_slow"] and e[9] == "legion_commander_overwhelming_odds" for e in events)
assert any(e[0] == 7084 and e[2] == "modifier_remove" and e[5] == "modifier_legion_commander_intimidate_slow" for e in events)
last_visible_while_hidden = []
for frame in frames:
    windrunner = frame[2][1]
    if len(windrunner) < 19 or not windrunner[18][1]:
        continue
    hidden_snapshot = windrunner[18][1]
    if "wraith_band" in windrunner[8] and "wraith_band" not in hidden_snapshot[2]:
        assert windrunner[7] & 10 == 8
        assert hidden_snapshot[0] <= frame[0]
        last_visible_while_hidden.append((frame[0], frame[1], hidden_snapshot))
assert last_visible_while_hidden, "lost-vision equipment regression"
print(f"OK {replay['id']}: {len(frames)} frames / {len(events)} events")
print("Observed +Wraith Band while hidden:", last_visible_while_hidden[0])


if "scoreEvents" in replay:
    scores = replay["scoreEvents"]
    by_tick = {f[0]: f for f in frames}
    assert len(scores) == 99 and scores[0][2:] == [0, 0] and scores[-1][2:] == [43, 55]
    for i, (tick, time, rad, dire) in enumerate(scores):
        assert by_tick[tick][1] == time
        assert [rad, dire] == [sum(h[12] for j, h in enumerate(by_tick[tick][2])
                                  if replay["teams"][j] == side) for side in (2, 3)]
        if i:
            assert (rad-scores[i-1][2], dire-scores[i-1][3]) in ((1, 0), (0, 1))
    assert [19058, 403.933, 8, 6] in scores
    print("OK scoreboard:", len(scores), "time-indexed records")

# A real hidden equipment change: the Radiant team only saw Sniper's Pogo
# Stick, while the full replay already shows Gunpowder Gauntlets.
fog_frame = next(f for f in frames if f[0] == 37185)
sniper = fog_frame[2][7]
assert sniper[7] & 5 == 4
assert sniper[18][0][0] == 35869
assert sniper[18][0][3] == ["pogo_stick", "enhancement_alert"]
assert sniper[19] == ["gunpowder_gauntlets", "enhancement_alert"]
assert replay["summary"][2][13] == ["ceremonial_robe", "enhancement_alert"]
assert {"pogo_stick", "gunpowder_gauntlets", "enhancement_alert"} <= set(replay["itemKeys"])
print("OK neutral gear: live, last-seen, and post-match slots")

# Keep post-match records out of the playback feed. The time at the horn
# belongs to normal events even if Clarity delivered it before the tick ended.
assert len(events) == 24909 and not any(e[2] == "purchase" for e in events)
assert any(e[:7] == [6940, 0, "damage", "shadow_demon", "invoker", None, 51]
           and e[12] == 1 for e in events)
for key in ("purchases", "skillUpgrades", "extraDamage"):
    rows = replay[key]
    assert all(a[0] <= b[0] and a[1] <= b[1] for a, b in zip(rows, rows[1:])), key
    assert all(row[1] <= replay["duration"] for row in rows), key

purchases = replay["purchases"]
assert len(purchases) == 495 and sum(t < 0 for _, t, _, _ in purchases) == 16
assert all(slot in range(10) and key and not key.startswith("item_")
           for _, _, slot, key in purchases)
assert [30858, 797.233, 4, "blink"] in purchases
assert next(f[1] for f in frames if "blink" in f[2][4][8][:6]) == 860.133
items = Counter(r[3] for r in purchases)
assert (items["ward_observer"], items["ward_sentry"], items["ward_dispenser"]) == (38, 52, 52)
assert (items["smoke_of_deceit"], items["dust"], items["recipe_bfury"], items["bfury"]) == (10, 4, 2, 2)
assert replay["support"][3] == [14, 17, 4, 1200, 2]
assert replay["support"][8] == [10, 19, 11, 1000, 0]
print("OK 495 purchase/combine records, pregame buys, delivery delay and support counters")

upgrades = replay["skillUpgrades"]
assert [4386, -85.133, 2, "juggernaut_blade_fury", 1] in upgrades
assert [8694, 58.467, 8, "shadow_demon_shadow_poison", 1] in upgrades
assert len(upgrades) == 265
assert not {"shadow_demon_shadow_poison_release", "techies_reactive_tazer_stop",
            "windrunner_focusfire_cancel", "zuus_cloud", "dragon_knight_fireball",
            "shadow_demon_demonic_cleanse"} & {r[3] for r in upgrades}
for slot in range(10):
    ranks = Counter()
    for _, _, owner, key, level in upgrades:
        if owner == slot:
            ranks[key] += 1
            assert level == ranks[key], (slot, key, level)
    if slot == 0:
        assert {k: n for k, n in ranks.items() if not k.startswith("special_bonus_")} == {
            "invoker_quas": 8, "invoker_wex": 8, "invoker_exort": 8}
        assert len(ranks) == 7
    else:
        assert ranks["special_bonus_attributes"] == 7
print("OK ability ranks, talents, Invoker orbs and multiple attribute points on one tick")

teams = replay["teams"]
slots = {name: i for i, name in enumerate(replay["heroNames"])}
summary = replay["summary"]
extra = replay["extraDamage"]
assert len(extra) == 4453
assert extra[:2] == [[6922, -0.6, 9, 0, "zuus_static_field", 17, "zuus", False, 0],
                     [6922, -0.6, 9, 0, "zuus_lightning_bolt", 100, "zuus", False, 0]]
assert [7080, 4.633, 8, 4, None, 13, "dragon_knight", True, 1] in extra
damage = [0] * 10
for tick, t, owner, target, _, amount, unit, illusion, category in extra:
    assert target in range(10) and amount > 0
    if owner is not None and teams[owner] != teams[target]:
        damage[owner] += amount
assert damage == [1720, 0, 0, 0, 0, 0, 0, 0, 3846, 117]
for e in events:
    if e[2] == "damage" and e[3] in slots and e[4] in slots:
        owner, target = slots[e[3]], slots[e[4]]
        if teams[owner] != teams[target]:
            damage[owner] += e[6]
assert damage == [s[9] for s in summary]
print("OK all 10 hero damage totals, including pregame, summons and enemy-hero illusions")

pairs = replay["killsByOpponent"]
assert len(pairs) == 10 and all(len(row) == 10 for row in pairs)
assert pairs[0] == [0, 0, 0, 0, 0, 3, 1, 1, 4, 1]
assert pairs[8] == [0, 3, 1, 2, 3, 0, 0, 0, 0, 0]
assert all(sum(row) == summary[i][1] for i, row in enumerate(pairs))
assert all(n == 0 for i, row in enumerate(pairs) for j, n in enumerate(row) if teams[i] == teams[j])
assert sum(map(sum, pairs)) == 98 and sum(s[2] for s in summary) == 99
assert all(sum(col) <= summary[j][2] for j, col in enumerate(zip(*pairs)))

reference = json.loads((root / "samples/9165034472-summary.json").read_text(encoding="utf-8"))
for i, player in enumerate(reference["players"]):
    assert slots[player["hero"]] == i and damage[i] == player["damage"]
    for index, field in ((7, "gpm"), (8, "xpm")):
        assert math.floor(summary[i][index] * 60 / replay["duration"]) == player[field]
print("OK 98 credited kills, 99 deaths and all 20 GPM/XPM values")
