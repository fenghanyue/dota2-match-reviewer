"""Account for every old cast and hit in seven Gyrocopter fixtures."""
import argparse
import csv
import hashlib
import json
from collections import Counter
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[4]
OLD = "e56506a6c76c1fe4a6e77666ba1b0d9624bd611d"


def fixtures():
    metadata = ROOT / "scripts/fixtures/battle/legacy.csv"
    with metadata.open(encoding="utf-8") as src:
        rows = [r for r in csv.DictReader(src) if r["script"] == "gyrocopter"]
    assert all(r["commit"] == OLD for r in rows)
    ids = [r["id"] for r in rows]
    assert len(ids) == len(set(ids)) == 7
    return ids


def named(pack, key, resolve_actor):
    # Both BattleExport versions write key(l.name) at 1 and key(l.actor)
    # at 23 in the extended cast only. Keep every other field unchanged.
    names, result = pack["names"], []
    assert len(names) == len(set(names))
    for values in pack[key]:
        allowed = [20, 22, 25] if key == "casts" else [14]
        assert len(values) in allowed
        row = list(values)
        for index in (1, 23) if resolve_actor and len(row) == 25 else (1,):
            assert type(row[index]) is int and 0 <= row[index] < len(names)
            row[index] = names[row[index]]
        result.append(tuple(row))
    return result


def read(directory, match):
    data = (directory / (match + ".json")).read_bytes()
    obj = json.loads(data)
    assert obj["id"] == match
    pack = obj["battle"]
    return hashlib.sha256(data).hexdigest(), {k: pack[k] for k in ["names", "casts", "hits"]}


def differences(left, right):
    # Include multiplicity. The ordered arrays are also verified separately.
    return dict(sorted(Counter(row[1] for row in (Counter(left) - Counter(right)).elements()).items()))


def report(a, b, key, skills):
    old = named(a, key, True)
    new = named(b, key, True)
    original = named(a, key, False) == named(b, key, False)
    left = [row for row in old if row[1] in skills]
    right = [row for row in new if row[1] in skills]
    assert left and left == right, key + " Gyrocopter rows or order changed"
    return {
        "e56506a6": len(old),
        "13d3fb0": len(new),
        "gyrocopter": len(left),
        "originalComparison": original,
        "actorNamesResolved": old == new,
        "onlyHistorical": differences(old, new),
        "only13d3fb0": differences(new, old),
    }


def tables(pack):
    data = [pack[name] for name in ("names", "casts", "hits")]
    content = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    return hashlib.sha256(content.encode("utf-8")).hexdigest()


def measure(match, old, before, skills):
    old_digest, historic = old
    digest, baseline = before
    if match == "9166249995":
        first = next(i for i, (x, y) in enumerate(zip(
            named(historic, "casts", False), named(baseline, "casts", False))) if x != y)
        assert first == 383
        for pack, ability, actor in ((historic, 37, 73), (baseline, 39, 78)):
            r = pack["casts"][first]
            assert (r[0], r[1], r[20], r[23]) == (452533, ability, -1, actor)
            assert pack["names"][ability] == "arc_warden_flux"
            assert pack["names"][actor] == "arc_warden"
    return {
        "e56506a6": old_digest, "13d3fb0": digest,
        "tables": {"e56506a6": tables(historic), "13d3fb0": tables(baseline)},
        **{k: report(historic, baseline, k, skills) for k in ("casts", "hits")},
    }


def verify(legacy, before, current):
    expected = json.loads((ROOT / "battle/heroes/gyrocopter/history.json").read_text(encoding="utf-8"))
    assert list(expected) == fixtures()
    manifest = ROOT / "battle/heroes/gyrocopter/manifest.json"
    skills = set(json.loads(manifest.read_text(encoding="utf-8"))["skills"])
    for match, pinned in expected.items():
        old = read(legacy, match)
        version = read(before, match)
        actual = measure(match, old, version, skills)
        assert actual == pinned, "history changed " + match
        recent = read(current, match)
        assert version == recent, "current names, events or bytes changed " + match
        assert measure(match, old, recent, skills) == actual
        print(match, actual["13d3fb0"], actual["casts"]["gyrocopter"], actual["hits"]["gyrocopter"])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("legacy", "before", "current"):
        parser.add_argument("--" + name, type=Path, required=True)
    if not __debug__:
        parser.error("assertions must be enabled")
    verify(**vars(parser.parse_args()))
