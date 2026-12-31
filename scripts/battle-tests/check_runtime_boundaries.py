"""Spot exact source literals in shared runtime code. Complement integration and deletion tests."""
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[2]
TOKEN = re.compile(r'''//[^\n]*|/\*[\s\S]*?\*/|(["'`])([a-z][a-z0-9_]*)\1''')


def source_names():
    keys = set()
    for group in ("heroes", "items", "units"):
        for path in (ROOT / "battle" / group).glob("*/manifest.json"):
            # Raw non-hero engine slots and map-only dictionary rows are data
            # format identifiers, not player or item sources.
            if group == "units" and not (path.parent / "index.js").exists():
                continue
            info = json.loads(path.read_text(encoding="utf-8"))
            keys.add(info["id"])
            keys.update(info["skills"])
            keys.update(info.get("eventTalents", []))
            keys.update(t for t in info.get("talents", []) if t.startswith("special_bonus_unique_"))
            keys.update(info.get("feed", {}))
            if group == "heroes":
                keys.add("npc_dota_hero_" + info["id"])
    return keys | {"modifier_" + k for k in keys}


def shared_files():
    parser = ROOT / "parser"
    for folder in (parser, parser / "battle", parser / "replay"):
        for case in sorted(folder.glob("*.java")):
            if not case.name.endswith("Test.java"):
                yield case
    yield from sorted((ROOT / "android/src").rglob("*.java"))
    web = ROOT / "web"
    # Generated pages include the registered code by design. Inspect their
    # input files in the shared tree, before bundling.
    generated = set((ROOT / ".gitignore").read_text(encoding="utf-8").splitlines())
    for file in sorted(web.rglob("*.js")):
        if file.relative_to(ROOT).as_posix() in generated or file == web / "talents.js":
            continue
        yield file


def violations(source, keys):
    for match in TOKEN.finditer(source):
        if match[2] in keys:
            yield source.count("\n", 0, match.start()) + 1, match[2]


def main():
    if not __debug__:
        raise RuntimeError("Expected assertions enabled")
    mock = {"hero_1", "item_2", "button_3", "modifier_button_3"}
    adverse = """// "item_2"
if (id === 'hero_1') {}
/* 'button_3' */
if (input.equals("item_2")) {}
if (key === `button_3`) {}
case 'modifier_button_3': break;"""
    assert list(violations(adverse, mock)) == [(2, "hero_1"), (4, "item_2"),
                                             (5, "button_3"), (6, "modifier_button_3")]
    keys = source_names()
    files = list(shared_files())
    problems = []
    for file in files:
        for line, key in violations(file.read_text(encoding="utf-8"), keys):
            problems.append(f"{file.relative_to(ROOT)}:{line} {key}")
    if problems:
        raise SystemExit("Move source-specific decisions to the owner\n" + "\n".join(problems))
    print("PASS", len(files), "shared runtime files checked for registered source literals")


if __name__ == "__main__":
    main()
