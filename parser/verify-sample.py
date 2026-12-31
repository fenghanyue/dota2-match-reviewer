"""Validate the test match export and post-match records against match 9165034472."""
import argparse
from collections import Counter
import json
import math
from pathlib import Path
import re
import runpy

cli = argparse.ArgumentParser(description=__doc__)
cli.add_argument("file", type=Path)
cli.add_argument("--owner", action="append", default=[])
args = cli.parse_args()
if not __debug__:
    cli.error("Run with Python assertions enabled")

# The test match must still be importable through Android.
root = Path(__file__).resolve().parents[1]
android_limits = root / "android/src/io/github/fenghanyue/dotareplay/ReplaySource.java"
limit_mib = int(re.search(r"MAX_REPLAY_JSON_MIB\s*=\s*(\d+);", android_limits.read_text())[1])
actual = args.file.stat().st_size
assert actual <= limit_mib * 1024 * 1024, f"Test replay export exceeds Android's {limit_mib} MiB import limit: {actual} bytes"

with open(args.file, encoding="utf-8") as source:
    replay = json.load(source)
assert replay["schema"] == 1 and replay["id"] == "9165034472"
assert replay["mapBuild"] in {f"dota_v705{i}" for i in range(3, 8)}, "missing supported DEM header build"
assert replay["winner"] == 3 and replay["scores"] == [43, 55]
assert abs(replay["duration"] - 2734.267) < 0.05
reference = json.loads((root / "samples/9165034472-summary.json").read_text(encoding="utf-8"))
assert replay["heroNames"] == [p["hero"] for p in reference["players"]]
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


def owner_checks():
    # Discover new cases independently. The original fixture ledger guards
    # against silently dropping a check when a source is moved or removed.
    registered = {p.parent.name: p.parent for p in (root / "battle").glob("*/*/manifest.json")}
    checks = {k: d / "verify_9165034472.py" for k, d in registered.items()
              if (d / "verify_9165034472.py").is_file()}
    requested = set(args.owner)
    if requested - registered.keys():
        cli.error(f"Unknown source {sorted(requested - registered.keys())}")
    selected = requested & checks.keys()
    if not selected:
        required = (root / "samples/9165034472-owners.txt").read_text().splitlines()
        assert set(required) <= checks.keys(), sorted(set(required) - checks.keys())
    for key in sorted(selected or checks):
        cases = runpy.run_path(str(checks[key]))
        cases["verify"](replay)
        damaged = cases["invalid"](replay)
        try:
            cases["verify"](damaged)
        except AssertionError:
            pass
        else:
            raise AssertionError(f"{key} accepted its corrupted fixture")
        print("OK", key, "observations and rejection")
    return bool(selected)


if owner_checks():
    raise SystemExit(0)

# Preserve exact row counts, order and shape across the independent checks.
# The two interleaved pickup rows are checked by their item source.
assert len(replay["objectives"]) == 6
assert [replay["objectives"][i] for i in (0, 2, 4, 5)] == [
    [62252, 1843.7, "roshan", 2, 2],
    [85462, 2617.4, "roshan", 4, 2],
    [88192, 2708.4, "barracks", 7, "npc_dota_goodguys_melee_rax_mid"],
    [88198, 2708.6, "barracks", 6, "npc_dota_goodguys_range_rax_mid"],
]
assert len(replay["permanentBuffs"]) == 10
assert all(replay["permanentBuffs"][i] == [] for i in (1, 2, 3, 7, 9))
assert len(replay["aghanimUpgrades"]) == 10
assert all(isinstance(row, list) and len(row) == 2 for row in replay["aghanimUpgrades"])
agh = replay["aghChanges"]
ult = replay["ultChanges"]
assert len(agh) == len(ult) == 10
for changes in agh + ult:
    assert changes[0][0] == replay["startTick"] and changes[-1][0] <= replay["endTick"]
    assert all(a[0] < b[0] and a[1:] != b[1:] for a, b in zip(changes, changes[1:]))
assert all(row[0][1:] == ["none", "none"] for row in agh)
assert [row[-1][1:] for row in agh] == replay["aghanimUpgrades"]
assert all(state in {"ready", "unlearned", "mana", "cooldown"} for rows in ult for _, state in rows)
print(f"OK {replay['id']}: {len(frames)} frames / {len(events)} events")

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

assert len(events) == 24909 and not any(e[2] == "purchase" for e in events)
for key in ("purchases", "skillUpgrades", "extraDamage"):
    rows = replay[key]
    assert all(a[0] <= b[0] and a[1] <= b[1] for a, b in zip(rows, rows[1:])), key
    assert all(row[1] <= replay["duration"] for row in rows), key

purchases = replay["purchases"]
assert len(purchases) == 495 and sum(t < 0 for _, t, _, _ in purchases) == 16
assert all(slot in range(10) and key and not key.startswith("item_")
           for _, _, slot, key in purchases)
assert replay["support"][3] == [14, 17, 4, 1200, 2]
assert replay["support"][8] == [10, 19, 11, 1000, 0]
print("OK 495 purchase/combine records, pregame buys, delivery delay and support counters")

upgrades = replay["skillUpgrades"]
assert len(upgrades) == 265
for slot in range(10):
    ranks = Counter()
    for _, _, owner, key, level in upgrades:
        if owner == slot:
            ranks[key] += 1
            assert level == ranks[key], (slot, key, level)

teams = replay["teams"]
slots = {name: i for i, name in enumerate(replay["heroNames"])}
summary = replay["summary"]
extra = replay["extraDamage"]
assert len(extra) == 4453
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

for i, player in enumerate(reference["players"]):
    assert slots[player["hero"]] == i and damage[i] == player["damage"]
    for index, field in ((7, "gpm"), (8, "xpm")):
        assert math.floor(summary[i][index] * 60 / replay["duration"]) == player[field]
print("OK 98 credited kills, 99 deaths and all 20 GPM/XPM values")
