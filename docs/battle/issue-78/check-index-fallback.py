#!/usr/bin/env python3
"""Rebuild the metadata-only audit from archived unsummed per-match records."""

import argparse
import csv
import gzip
import hashlib
import json
import re
from collections import Counter
from pathlib import Path

HERE = Path(__file__).resolve().parent
RESULTS = HERE / "results"
REPO = HERE.parents[2]
FIELDS = ("itemKeys purchases skillKeys upgrades battleNames combatRows additions stacks "
          "removals otherEvents publishedStatuses dynamicChoices legacyIntervals paintCalls "
          "changedScenes").split()
PLAYBACK = ("replay-profile.js data.js common.js battle-catalog.js battle-index.js "
            "battle.js battle-status.js player-controls.js replay.js").split()


def sha(data):
    return hashlib.sha256(data).hexdigest()


def packed(value):
    return json.dumps(value, separators=(",", ":"), ensure_ascii=False).encode()


def check_sources(checks, owners):
    expected = [sha((REPO / "scripts" / name).read_bytes())
                for name in ("audit-battle-fallback.cjs", "battle-record-coverage.cjs")]
    expected.extend([name, sha((REPO / "web" / name).read_bytes())] for name in PLAYBACK)
    assert expected == checks, "Build the recorded player before checking sources"
    unresolved = [file.parent.name for name in ("heroes", "items", "units")
                  for file in sorted((REPO / "battle" / name).glob("*/manifest.json"))
                  if not file.with_name("index.js").exists()]
    assert unresolved == owners, "The set of metadata-only entries changed"


def main():
    if not __debug__:
        raise RuntimeError("Run Python with assertions enabled")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--sources", action="store_true", help="compare the current built player")
    parser.add_argument("--cache", type=Path, help="audit-battle-fallback.cjs cache directory")
    parser.add_argument("--inputs", type=Path, help="baseline exports with the repaired Phoenix export")
    args = parser.parse_args()
    run = json.loads((RESULTS / "index-fallback-run.json").read_bytes())
    summary = json.loads((RESULTS / "index-fallback-summary.json").read_bytes())
    archive = (RESULTS / "index-fallback-rows.jsonl.gz").read_bytes()
    assert run["exit"] == 0 and sha(archive) == run["compressedSHA256"]
    raw = gzip.decompress(archive)
    assert sha(raw) == run["uncompressedSHA256"]
    records = raw.splitlines()
    assert len(records) == len(run["inputs"]) == run["records"] == summary["matches"] == 165

    table = (HERE / "index-fallback.tsv").read_bytes()
    assert sha(table) == summary["tableSha256"]
    header, *rows = csv.reader(table.decode().splitlines(), delimiter="\t")
    assert header == ["owner", "kind", "staticItemChoice", *FIELDS, "matches", "ids"]
    owners = [row[0] for row in rows]
    assert len(rows) == len(set(owners)) == summary["sources"] == 458
    catalog = [[owner, {"kind": kind, "option": option}] for owner, kind, option, *_ in rows]
    signature = sha(packed([run["checks"], catalog]))
    assert signature == run["signature"]
    if args.sources:
        check_sources(run["checks"], owners)

    by_owner = {owner: Counter() for owner in owners}
    games = {owner: [] for owner in owners}
    modeled, cache, counts = [], [], Counter()
    for game, record in zip(sorted(run["inputs"]), records, strict=True):
        row = json.loads(record)
        assert re.fullmatch(r"[0-9]+", game) and row["id"] == game and row["unknown"] == {}, game
        digest = run["inputs"][game]
        assert re.fullmatch(r"[a-f0-9]{64}", digest), game
        key = sha((signature + digest).encode())
        cache.append([key, sha(record)])
        if args.cache:
            assert (args.cache / (key + ".json")).read_bytes() == record, game
        if args.inputs:
            with (args.inputs / (game + ".json")).open("rb") as source:
                assert hashlib.file_digest(source, "sha256").hexdigest() == digest, game
        candidate = False
        for owner, values in row["counts"].items():
            assert values and set(values) <= set(FIELDS), (game, owner)
            assert all(type(n) is int and n >= 0 for n in values.values()), (game, owner)
            games[owner].append(game)
            by_owner[owner].update(values)
            counts.update(values)
            # Only battle tables and events require a full model. Static catalogs and
            # purchases occupy the first four columns; the last five are model outputs.
            if any(values.get(name) for name in FIELDS[4:10]):
                candidate = True
        assert row["candidate"] is candidate, game
        if candidate:
            modeled.append(game)
    assert sha(packed(cache)) == run["cacheSHA256"]
    assert modeled == summary["modeled"]
    assert {name: counts[name] for name in FIELDS} == summary["fields"]
    assert not summary["findings"] and not summary["unknown"]
    assert all(counts[name] == 0 for name in ["combatRows", *FIELDS[10:]])

    rebuilt, matches = ["\t".join(header)], Counter()
    for owner, kind, option, *_ in rows:
        values, ids = by_owner[owner], games[owner]
        matches.update(name for name in FIELDS if values[name])
        matches["matches"] += int(bool(ids))
        rebuilt.append("\t".join([owner, kind, option, *(str(values[k]) for k in FIELDS),
                                  str(len(ids)), ",".join(ids) or "-"]))
    assert ("\n".join(rebuilt) + "\n").encode() == table
    assert dict(matches) == summary["byOwner"]
    print(f"PASS {len(records)} matches, {len(modeled)} models, {len(rows)} metadata entries, "
          f"{matches['matches']} observed, table {sha(table)}")


if __name__ == "__main__":
    main()
