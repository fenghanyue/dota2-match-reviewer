"""Validate the bundled match export, including an observed hidden purchase."""
import json
from pathlib import Path
import re
import sys

# The same built-in raw replay must still be importable through Android.
root = Path(__file__).resolve().parents[1]
android_limits = root / "android/src/io/github/fenghanyue/dotareplay/ReplaySource.java"
limit_mib = int(re.search(r"MAX_REPLAY_JSON_MIB\s*=\s*(\d+);", android_limits.read_text())[1])
actual = Path(sys.argv[1]).stat().st_size
assert actual <= limit_mib * 1024 * 1024, f"Built-in replay export exceeds Android's {limit_mib} MiB import limit: {actual} bytes"

with open(sys.argv[1], encoding="utf-8") as source:
    replay = json.load(source)
assert replay["schema"] == 1 and replay["id"] == "9165034472"
assert replay["mapBuild"] in {"dota_v7053", "dota_v7054"}, "missing supported DEM header build"
assert replay["winner"] == 3 and replay["scores"] == [43, 55]
assert abs(replay["duration"] - 2734.267) < 0.05
assert replay["heroNames"] == ["invoker", "windrunner", "juggernaut", "techies",
    "dragon_knight", "faceless_void", "legion_commander", "sniper", "shadow_demon", "zuus"]
ids = replay["steamIds"]
assert len(ids) == len(set(ids)) == len(replay["heroNames"])
assert all(isinstance(value, str) and re.fullmatch("[0-9]{17}", value)
           and 0 < int(value) - 76561197960265728 < 0xffffffff for value in ids)
assert replay["teamTags"] == [None, None] and replay["leagueId"] is None
assert replay["kda"] == [row[1:4] for row in replay["summary"]]
print("OK player identities, team metadata and KDA")
frames = replay["frames"]
events = replay["events"]
assert len(frames) >= 8000 and len(events) >= 24000 and len(replay["towers"]) == 22
assert all(a[0] < b[0] and a[1] <= b[1] for a, b in zip(frames, frames[1:]))
assert all(a[0] <= b[0] and a[1] <= b[1] for a, b in zip(events, events[1:]))
assert all(len(frame[2]) == 10 for frame in frames)
assert all(hero is not None and all(x is not None for x in hero[:8]) for f in frames for hero in f[2])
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
