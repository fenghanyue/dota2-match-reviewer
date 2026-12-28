"""Verify local DEM fixtures and optionally re-export selected samples.

Usage: python3 scripts/export-battle-samples.py DEM_DIR [OUTPUT_DIR] [--group reference]
Without OUTPUT_DIR only the compressed file digests are checked.
Select --group units (lane and neutral creeps), --group projectiles
(long games with projectile talents or Spark Wraith), or both.
"""
import argparse
import csv
import hashlib
import os
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = ROOT / 'scripts/fixtures/battle/samples.csv'


def locate(folder, row):
    match = row['id']
    files = sorted(p for p in folder.glob(match + '*') if p.is_file()
                   and p.name[len(match):].startswith(('_', '.'))
                   and p.name.endswith(('.dem', '.dem.bz2', '.dem.zst', '.zst')))
    for path in files:
        digest = hashlib.sha256()
        with path.open('rb') as source:
            for block in iter(lambda: source.read(1024 * 1024), b''):
                digest.update(block)
        if digest.hexdigest() == row['sha256']:
            return path
    raise ValueError(f"{match} expected sha256 {row['sha256']}, examined {len(files)} file(s)")


def main():
    with MANIFEST.open(newline='') as source:
        records = list(csv.DictReader(source))
    with MANIFEST.with_name('units.csv').open(newline='') as source:
        holdout = list(csv.DictReader(source))
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('dems', type=Path)
    p.add_argument('output', type=Path, nargs='?')
    p.add_argument('--group', action='append', choices=sorted({r['group'] for r in records + holdout}))
    p.add_argument('--id', action='append', dest='ids', metavar='MATCH')
    args = p.parse_args()
    # Keep the original 133-match default for measure-battle.cjs --full.
    if args.group or args.ids:
        records.extend(holdout)
    rows = [r for r in records if (not args.group or r['group'] in args.group)
            and (not args.ids or r['id'] in args.ids)]
    if not rows or (args.ids and set(args.ids) != {r['id'] for r in rows}):
        p.error('Unknown ID or incompatible selection')
    inputs, errors = {}, []
    for row in rows:
        try:
            inputs[row['id']] = locate(args.dems, row)
        except (OSError, ValueError) as err:
            errors.append(str(err))
    if errors:
        raise SystemExit('\n'.join(errors))
    print(f'Verified {len(inputs)} compressed replay digests', flush=True)
    if not args.output:
        return
    args.output.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as cache:
        env = dict(os.environ, REPLAY_COMPACT='1')
        env.setdefault('CLARITY_DEPS_DIR', cache)
        for match, path in inputs.items():
            with tempfile.TemporaryDirectory(dir=args.output) as stage:
                target = Path(stage) / (match + '.json')
                subprocess.run(['bash', ROOT / 'parser/export-replay.sh', path, target],
                               env=env, check=True)
                target.replace(args.output / target.name)


if __name__ == '__main__':
    main()
