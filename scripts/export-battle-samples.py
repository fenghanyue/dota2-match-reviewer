"""Verify local DEM fixtures and optionally re-export selected samples.

Usage: python3 scripts/export-battle-samples.py DEM_DIR [OUTPUT_DIR] [--group reference]
Without OUTPUT_DIR only the compressed file digests are checked.
Select --group units (lane and neutral creeps), --group projectiles
(long games with projectile talents or Spark Wraith), or both.
--all includes 133 reference, 14 map and 18 specialist matches.
--resume verifies saved outputs and compiles one JVM exporter per batch.
"""
import argparse
import csv
import hashlib
import os
import runpy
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
    with MANIFEST.with_name('extra.csv').open(newline='') as source:
        holdout.extend(dict(row, group='extra') for row in csv.DictReader(source))
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('dems', type=Path)
    p.add_argument('output', type=Path, nargs='?')
    p.add_argument('--group', action='append', choices=sorted({r['group'] for r in records + holdout}))
    p.add_argument('--id', action='append', dest='ids', metavar='MATCH')
    p.add_argument('--all', action='store_true', help='Include all pinned fixtures')
    p.add_argument('--resume', action='store_true', help='Use and validate per-match receipts')
    p.add_argument('--root', type=Path, help='Parser checkout for --resume, defaults to this checkout')
    args = p.parse_args()
    if args.all and (args.group or args.ids):
        p.error('--all cannot be combined with --id or --group')
    if args.root and not args.resume:
        p.error('--root requires --resume')
    if args.resume and not args.output:
        p.error('--resume requires an output folder')
    # Keep the original 133-match default for measure-battle.cjs --full.
    if args.all or args.group or args.ids:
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
        if args.resume:
            path = ROOT / 'scripts/battle-tests/export_batch.py'
            archives = {row['id']: row['sha256'] for row in rows}
            runpy.run_path(str(path))['export'](args.root or ROOT, args.output, inputs, archives, Path(cache))
            return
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
