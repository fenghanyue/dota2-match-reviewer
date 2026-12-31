"""Time the unmodified one-directory CLI including all seven boundary scans."""
import argparse
import hashlib
import json
import os
import resource
import subprocess
import time
from datetime import datetime, timezone
from pathlib import Path

from history import ROOT, fixtures

SCRIPT = "scripts/test-battle-gyrocopter.cjs"
ENV = {"REPLAY_BOUNDARY_VISION": "1"}


def inputs(directory):
    reference = json.loads((ROOT / "battle/heroes/gyrocopter/history.json").read_bytes())
    hashes = {}
    for match in fixtures():
        data = (directory / (match + ".json")).read_bytes()
        hashes[match] = hashlib.sha256(data).hexdigest()
        assert hashes[match] == reference[match]["13d3fb0"], match
    return hashes


def subject(root, side):
    # Pin the same checkout and runtime contents as the real/page trials.
    source = ROOT / "scripts/battle-tests/trials/identity.cjs"
    js = """
    const {subject} = require(process.argv[1]);
    const state = subject({root:process.argv[2], legacySuite:process.argv[3] === 'before'});
    const {sources, environment} = state.identity;
    console.log(JSON.stringify({sources,environment,affinity:state.environment.affinity}));
    """
    value = subprocess.check_output(["node", "-e", js, source, root, side], cwd=root)
    return json.loads(value)


def run(side, number, root, replays, out):
    folder = out / side / str(number)
    root, replays = root.resolve(), replays.resolve()
    assert root.is_dir() and (root / SCRIPT).is_file()
    hashes, state = inputs(replays), subject(root, side)
    folder.mkdir(parents=True, exist_ok=False)
    log, err = folder / "real.log", folder / "real.err"
    record = {
        "side": side, "round": number, "command": ["node", SCRIPT, "{replays}"],
        "env": ENV, "inputs": hashes, "subject": state,
        "start": datetime.now(timezone.utc).isoformat(),
    }
    (folder / "started.json").write_text(json.dumps(record, indent=2) + "\n")
    with log.open("xb") as stdout, err.open("xb") as stderr:
        before = resource.getrusage(resource.RUSAGE_CHILDREN)
        start = time.monotonic_ns()
        result = subprocess.run(["node", SCRIPT, replays], cwd=root,
                                env={**os.environ, **ENV}, stdout=stdout, stderr=stderr)
        elapsed = time.monotonic_ns() - start
        after = resource.getrusage(resource.RUSAGE_CHILDREN)
    final = {
        **record, "elapsedNs": elapsed, "status": result.returncode,
        "userSeconds": after.ru_utime - before.ru_utime,
        "systemSeconds": after.ru_stime - before.ru_stime,
        "stdout": hashlib.sha256(log.read_bytes()).hexdigest(),
        "stderr": hashlib.sha256(err.read_bytes()).hexdigest(),
    }
    (folder / "finished.json").write_text(json.dumps(final, indent=2) + "\n")
    result.check_returncode()
    assert inputs(replays) == hashes
    assert subject(root, side) == state
    assert [row.split()[0] for row in log.read_text().splitlines()] == fixtures()
    assert final["userSeconds"] > 0 and final["systemSeconds"] >= 0
    (folder / "ok.json").write_text(json.dumps(final, indent=2) + "\n")
    print(side, number, final["stdout"], elapsed / 1e9)


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    if not __debug__:
        cli.error("enable Python assertions")
    cli.add_argument("--side", choices=["before", "current"], required=True)
    cli.add_argument("--round", dest="number", type=int, required=True, choices=[1, 2, 3])
    for name in ("root", "replays", "out"):
        cli.add_argument("--" + name, type=Path, required=True)
    run(**vars(cli.parse_args()))
