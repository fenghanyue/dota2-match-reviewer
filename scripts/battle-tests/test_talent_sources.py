"""Verify the offline display rows and any owner-specific feed checks."""
import argparse
from pathlib import Path
import runpy


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--owner", action="append", default=[])
    args = cli.parse_args()
    if not __debug__:
        cli.error("Run with assertions enabled")
    build = runpy.run_path(str(Path(__file__).resolve().parents[1] / "build-talents.py"))
    available = set(build["hero_keys"](None))
    selected = available.intersection(args.owner) if args.owner else available
    if not selected:
        cli.error("Select at least one known hero")
    output = build["OUTPUT"].read_text(encoding="utf-8")
    if not args.owner:
        assert output == build["build"](None), "Offline player talent file is stale"
    rows = {row.removesuffix(",") for row in output.splitlines()}
    tests = 0
    for hero in sorted(selected):
        spec = build["hero_file"](hero)
        assert build["entry"](hero, spec["choices"]) in rows, hero
        case = build["HEROES"] / hero / "verify_talents.py"
        if case.is_file():
            runpy.run_path(str(case))["verify"](build, spec)
            tests += 1
    print("PASS", len(selected), "offline trees,", tests, "owner feed checks")


if __name__ == "__main__":
    main()
