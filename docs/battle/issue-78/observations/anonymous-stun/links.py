"""Recompute the 165-input timed control inventory from the original exports."""
import collections
import gzip
import json
import sys
from pathlib import Path

here = Path(__file__).resolve().parent
keys = json.loads((here / "skills.json").read_text(encoding="utf-8"))


def collect(folder):
    records = {}
    same_team = collections.Counter()
    for source in sorted(folder.glob("9*.json")):
        if not source.stem.isdigit():
            continue
        with source.open("rb") as stream:
            data = json.load(stream)
        assert str(data["id"]) == source.stem
        battle = data["battle"]
        names = battle["names"]
        groups = {skill: [] for skill in keys if skill in names}
        for i, link in enumerate(battle.get("links", [])):
            index = link[8]
            skill = names[index] if 0 <= index < len(names) else None
            if skill not in groups:
                continue
            kind = names[link[2]]
            if kind in keys[skill][1:]:
                groups[skill].append([i, link])
                if skill == "alchemist_unstable_concoction_throw":
                    target, actor = link[1], link[3]
                    assert 0 <= target < 10 and 0 <= actor < 10
                    same_team[data["teams"][target] == data["teams"][actor]] += 1
        records[source.stem] = groups
        del data, battle
    assert same_team == {True: 39, False: 159}
    return records


def check(records):
    assert len(records) == 165
    assert len([row for row in records.values() if row]) == 80
    summary = {k: collections.Counter() for k in keys}
    for game in records.values():
        for skill, links in game.items():
            summary[skill]["gamesWithKey"] += 1
            if links:
                summary[skill]["gamesWithRows"] += 1
            summary[skill]["rows"] += len(links)
            seen = set()
            for i, link in links:
                assert i not in seen and i >= 0
                seen.add(i)
                if len(link) >= 13 and 0 <= link[1] < 10 and 0 <= link[3] < 10:
                    summary[skill]["withMaskAndSlots"] += 1
    assert sum(v["rows"] for v in summary.values()) == 5987
    for key, expected in [
        ("dragon_knight_dragon_tail", (3, 74)),
        ("alchemist_unstable_concoction_throw", (6, 198)),
        ("alchemist_unstable_concoction", (0, 0)),
        ("terrorblade_terror_wave", (1, 15)),
        ("kunkka_torrent", (9, 367)),
        ("kunkka_tidal_wave", (4, 33)),
    ]:
        assert (summary[key]["gamesWithRows"], summary[key]["rows"]) == expected
    return summary


if __name__ == "__main__":
    with gzip.open(here / "links.json.gz", "rt", encoding="utf-8") as stream:
        reference = json.load(stream)
    if len(sys.argv) == 2:
        assert collect(Path(sys.argv[1])) == reference
    else:
        assert len(sys.argv) == 1
    print(json.dumps(check(reference), indent=2))
