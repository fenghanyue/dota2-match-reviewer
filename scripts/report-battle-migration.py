#!/usr/bin/env python3
"""Resolve historical keys to the current source trees without running a decoder."""
import argparse
import csv
from collections import defaultdict
from io import StringIO
from pathlib import Path
import runpy

ROOT = Path(__file__).resolve().parents[1]
REPORT = ROOT / "docs/battle/issue-78"
BUILD = runpy.run_path(str(ROOT / "parser/sources.py"))


def read_baseline():
    with (REPORT / "baseline.tsv").open(encoding="utf-8", newline="") as f:
        rows = {}
        for row in csv.DictReader(f, delimiter="\t"):
            key = row["内部名"]
            if key in rows:
                raise ValueError("Duplicate baseline key " + key)
            names = row["专项目录"]
            dirs = set(names.split("|")) if names.startswith("battle/") else set()
            rows[key] = row["类别"], dirs, row["原结论"]
    return rows


def source_row(kind, folder, data):
    names = sorted(p.name for p in folder.iterdir() if p.is_file())

    def group(extension):
        return [s for s in names if s.endswith(extension)]

    methods = BUILD["components"](folder)
    runtime = [s for s in group(".java") if not s.endswith("Test.java")]
    javascript = group(".js")
    tests = group("Test.java") + group(".cjs") + group(".py")

    def paths(subfolder):
        return sorted(p.relative_to(folder).as_posix() for p in (folder / subfolder).glob("*") if p.is_file())

    if kind != "event":
        # Guard the historical executable paths independently of document rendering.
        # A data-only record can still have its own HUD, upgrade or item tests.
        required = set()
        if kind == "hero" or methods or "index.js" in names:
            required.update(("index.js", "view.js", "status.js", "vision.cjs"))
            for suffix in ("Definition.java", "Release.java", "ReleaseTest.java"):
                if len(group(suffix)) != 1:
                    raise ValueError(f"{folder} requires one {suffix}")
        if kind == "item":
            required.add("inventory.cjs")
        if required.difference(names):
            raise ValueError(f"Missing {sorted(required.difference(names))} in {folder}")
    return [kind, folder.name, folder.relative_to(ROOT).as_posix(), len(data.get("skills", [])),
            len(data.get("panel", [])), len(data.get("talents", [])), group(".json"),
            runtime, javascript, paths("styles"), paths("android"), tests, paths("audit")]


def key_status(kind, key, owners, active, routed, data):
    if kind == "天赋":
        if key in routed:
            return "专项天赋与记录归属"
        return "按各天赋树保留" if owners else "保留历史目录项"
    if kind == "英雄":
        return "迁入英雄专项"
    owner = routed[key]
    if owner in active:
        return "迁入物品专项" if kind == "物品" else "迁入所属技能来源"
    if kind == "物品":
        if data[owner].get("permanent") or data[owner].get("upgrades"):
            return "物品栏与升级记录"
        return "物品目录与独立显示检查"
    return "保留技能目录与原有记录入口"


def collect():
    baseline = read_baseline()
    entries = dict(baseline)
    providers = BUILD["manifests"]()
    owners = defaultdict(set)
    routed, active, data, folders = {}, set(), {}, {}
    sources = [["来源", "内部名", "专项目录", "技能或物品键", "英雄页", "天赋槽",
                "数据", "Java", "播放器", "样式", "Android", "检查与证据", "独立取证"]]
    def assign(key, category, owner):
        owners[key].add(owner)
        if entries.setdefault(key, (category, set(), "补录"))[0] != category:
            raise ValueError(f"Category change for {key}")

    for owner, (kind, folder, manifest) in providers.items():
        data[owner] = manifest
        folders[owner] = folder.relative_to(ROOT).as_posix()
        sources.append(source_row(kind, folder, manifest))
        if BUILD["components"](folder):
            active.add(owner)
        for key in BUILD["source_keys"](manifest):
            if key in routed:
                raise ValueError(f"Same raw key registered twice: {key}")
            routed[key] = owner
        if kind == "hero":
            assign(owner, "英雄", owner)
        for key in manifest["skills"]:
            assign(key, "物品" if kind == "item" else "技能", owner)
        for key in manifest.get("talents", []):
            assign(key, "天赋", owner)
    for folder in sorted((ROOT / "battle/events").iterdir()):
        if folder.is_dir():
            sources.append(source_row("event", folder, {}))

    keys = [["类别", "内部名", "迁移结果", "现行专项目录", "原始键分发", "英雄页",
             "参数字段", "13d3fb0 机制验收"]]
    for key, (category, old_paths, old_status) in entries.items():
        new_paths = {folders[o] for o in owners[key]}
        if not old_paths <= new_paths:
            raise ValueError(f"Baseline ownership lost for {key}: {sorted(old_paths - new_paths)}")
        if old_status in {"已验证", "部分还原"} and not (owners[key] & active):
            raise ValueError(f"Baseline implementation lost for {key}")
        status = key_status(category, key, owners[key], active, routed, data)
        record = data.get(routed.get(key), {})
        fields = list(record.get("parameters", {}).get(key, {}))
        panel = key in record.get("panel", [])
        keys.append([category, key, status, sorted(new_paths), routed.get(key, "—"),
                     "是" if panel else "—", fields, old_status])
    return {"migration.tsv": keys, "sources.tsv": sources}


def as_tsv(table):
    output = StringIO()
    writer = csv.writer(output, delimiter="\t", lineterminator="\n")
    for row in table:
        writer.writerow([("|".join(v) or "—") if isinstance(v, list) else v for v in row])
    return output.getvalue().encode()


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    mode = cli.add_mutually_exclusive_group()
    mode.add_argument("--write", action="store_true", help="rebuild both migration ledgers")
    mode.add_argument("--check", action="store_true", help="require exact published tables")
    options = cli.parse_args()
    for name, table in collect().items():
        path = REPORT / name
        content = as_tsv(table)
        if options.write:
            path.write_bytes(content)
        if options.check and path.read_bytes() != content:
            raise SystemExit(f"Stale migration ledger {name}")
        print(name, len(table) - 1, "records")


if __name__ == "__main__":
    main()
