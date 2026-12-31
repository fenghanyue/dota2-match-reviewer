"""Inspect raw event-table changes between registered historical exports."""
import argparse
import csv
import hashlib
import json
import runpy
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]


def registrations():
    tests = {}
    for cases in sorted((ROOT / "battle/heroes").glob("*/cases.json")):
        for rule in json.loads(cases.read_bytes()):
            script = rule.get("legacy")
            if not script:
                continue
            manifest = json.loads(cases.with_name("manifest.json").read_bytes())
            keys = set(manifest["skills"]) | set(manifest.get("eventTalents", []))
            keys.update(t for t in manifest.get("talents", []) if t.startswith("special_bonus_unique_"))
            assert script not in tests
            tests[script] = (manifest["id"], keys, set(rule["samples"]))
    index = ROOT / "scripts/fixtures/battle/legacy.csv"
    with index.open(encoding="utf-8") as source:
        rows = list(csv.DictReader(source))
    assert set(tests) == {row["script"] for row in rows}
    unique = {(row["script"], row["id"]) for row in rows}
    assert len(rows) == len(unique)
    return tests, rows


def resolve(pack, kind):
    names = pack["names"]
    result = []
    for raw in pack[kind]:
        row = list(raw)
        assert 0 <= row[1] < len(names)
        row[1] = names[row[1]]
        if kind == "casts" and len(row) == 25:
            assert 0 <= row[23] < len(names)
            row[23] = names[row[23]]
        result.append(tuple(row))
    return result


def read(directory, match):
    data = (directory / (match + ".json")).read_bytes()
    document = json.loads(data)
    assert document["id"] == match
    battle = document["battle"]
    return {
        "sha": hashlib.sha256(data).hexdigest(),
        "roster": document["heroNames"],
        "regions": battle.get("regions", []),
        "casts": resolve(battle, "casts"),
        "hits": resolve(battle, "hits"),
    }


def delta(earlier, later, keys):
    # Report total changes by exact row content and multiplicity. Also record
    # ordered equality independently, including the selected event keys.
    left = [row for row in earlier if row[1] in keys]
    right = [row for row in later if row[1] in keys]
    edits = []
    for a, b in [(left, right), (right, left)]:
        changed = (Counter(a) - Counter(b)).elements()
        count = Counter(row[1] for row in changed)
        edits.append(",".join(f"{key}={count[key]}" for key in sorted(count)) or "-")
    return [
        len(earlier), len(later), sum((Counter(earlier) & Counter(later)).values()),
        int(earlier == later), len(left), len(right), int(left == right), *edits,
    ]


def verify(old, before, current):
    assert old["roster"] == before["roster"], "historical roster changed"
    assert before == current, "export digest, roster or exact ordered events changed"


def field_checks():
    handlers = {}
    for source in Path(__file__).resolve().parent.glob("observations/*/history_fields.py"):
        spec = runpy.run_path(str(source))
        for match, table in spec["TARGETS"]:
            key = source.parent.name, match, table
            assert key not in handlers
            handlers[key] = spec["check"]
    return handlers


def check_cells(handlers, owner, match, table, keys, old, prior):
    left = [r for r in old[table] if r[1] in keys]
    right = [r for r in prior[table] if r[1] in keys]
    verify_fields = handlers.pop((owner, match, table), None)
    if not verify_fields:
        assert left == right, (owner, match, table, "inspect historical event difference")
        return "-"
    assert left != right
    result = verify_fields(match, table, left, right, prior)
    # A missing row, repeated row or changed timestamp must never check out.
    altered = [(right[0][0] + 1, *right[0][1:]), *right[1:]]
    for wrong in [right[:-1], [*right, right[-1]], altered]:
        try:
            verify_fields(match, table, left, wrong, prior)
        except AssertionError:
            continue
        raise AssertionError((owner, match, table, "accepted corrupted historical event"))
    return result


def inspect(legacy, before, current):
    handlers = field_checks()
    tests, fixtures = registrations()
    columns = [
        "历史任务", "来源", "比赛", "历史提交", "历史文件 SHA-256", "两版共同文件 SHA-256",
        "事件", "历史行", "13d3fb0 行", "内容相同行", "全体同序相等",
        "来源历史行", "来源13d3fb0 行", "来源同序相等", "来源仅旧侧", "来源仅 13d3fb0", "已核对历史变化",
    ]
    rows = []
    for item in fixtures:
        script, match = item["script"], item["id"]
        owner, keys, ids = tests[script]
        assert match in ids, script + " " + match
        old = read(legacy / script, match)
        prior = read(before, match)
        verify(old, prior, read(current, match))
        for field in ["casts", "hits"]:
            rows.append([
                script, owner, match, item["commit"], old["sha"], prior["sha"],
                field, *delta(old[field], prior[field], keys),
                check_cells(handlers, owner, match, field, keys, old, prior),
            ])
    assert not handlers, list(handlers)
    writer = csv.writer(sys.stdout, delimiter="\t", lineterminator="\n")
    writer.writerow(columns)
    writer.writerows(rows)


def test():
    tests, fixtures = registrations()
    assert len(tests) == 16 and len(fixtures) == 35
    registered = {(owner, match) for owner, _, ids in tests.values() for match in ids}
    for owner, match, field in field_checks():
        assert field in ("hits", "casts") and (owner, match) in registered
    row = [120, 0, -1] + [0] * 20 + [1, 2]
    first = resolve({"names": ["key", "actor"], "casts": [row]}, "casts")
    other = row.copy()
    other[1], other[23] = 1, 0
    second = resolve({"names": ["actor", "key"], "casts": [other]}, "casts")
    assert first == second
    assert delta(first, second * 2, {"key"}) == [1, 2, 1, 0, 1, 2, 0, "-", "key=1"]
    altered = [(121, *first[0][1:])]
    assert delta(first + altered, altered + first, {"key"}) == [2, 2, 2, 0, 2, 2, 0, "-", "-"]
    old = {"sha": "a", "roster": ["actor"], "casts": first}
    for change in ({"sha": "b"}, {"roster": ["other"]}, {"casts": altered}):
        try:
            verify(old, old, {**old, **change})
        except AssertionError:
            continue
        raise AssertionError("accepted changed input")
    print("PASS registrations, name columns, multiplicity, ordering, content and digests")


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--self-test", action="store_true")
    for name in ("legacy", "before", "current"):
        cli.add_argument("--" + name, type=Path)
    args = cli.parse_args()
    if not __debug__:
        cli.error("enable Python assertions")
    if args.self_test:
        test()
    elif args.legacy and args.before and args.current:
        inspect(args.legacy, args.before, args.current)
    else:
        cli.error("pass --legacy, --before and --current")
