"""Read independent audit streams in one Clarity pass per fixed sample.

Build scripts/build-battle-audits.py DIR, then javac @DIR/audits.args.
Point --classpath at those classes and the pinned Clarity jars.
"""
import argparse
import csv
from hashlib import sha256
import json
from pathlib import Path
import subprocess
import runpy
import tempfile
import time

ROOT = Path(__file__).resolve().parents[1]


def digest(path):
    h = sha256()
    with path.open('rb') as data:
        for chunk in iter(lambda: data.read(1 << 20), b''):
            h.update(chunk)
    return h.hexdigest()


def unpack(archive, stage):
    """Use the archive's magic bytes even if the mirror renamed the file."""
    with archive.open('rb') as stream:
        magic = stream.read(8)
    dem = stage / 'input.dem'
    if magic.startswith(b'PBDEMS2\0'):
        dem = archive
    elif magic.startswith((b'\x28\xb5\x2f\xfd', b'BZh')):
        decoder = 'bzip2' if magic.startswith(b'BZh') else 'zstd'
        with dem.open('wb') as output:
            subprocess.run([decoder, '-dc', '--', archive], stdout=output, check=True)
    else:
        raise ValueError(f'Bad DEM header in {archive}')
    return dem


def collect(args, row, extras):
    match = row['id']
    sources = sorted(p for p in args.demos.glob(match + '*')
                     if p.is_file() and p.name[len(match):].startswith(('_', '.'))
                     and p.name.endswith(('.dem', '.dem.bz2', '.dem.zst', '.zst')))
    archive = next((p for p in sources if digest(p) == row['sha256']), None)
    if not archive:
        raise ValueError(f"{match} needs the sample with SHA-256 {row['sha256']}")
    target = args.out / match
    if target.exists():
        raise FileExistsError(f'{target} already exists. Use a new output directory.')
    before = time.monotonic()
    with tempfile.TemporaryDirectory(dir=args.out) as path:
        stage = Path(path)
        dem = unpack(archive, stage)
        work = stage / 'raw'
        subprocess.run(['java', '-XX:ActiveProcessorCount=1', '-Xmx1300m',
                        f'-Djava.io.tmpdir={stage}', '-cp', args.classpath,
                        'io.github.fenghanyue.dotareplay.BattleAuditRun',
                        dem, work, *extras], check=True)
        meta = dict(id=match, dem=row['sha256'], observers=extras,
                    seconds=round(time.monotonic() - before, 3),
                    sha256={p.name: digest(p) for p in sorted(work.glob('*.gz'))})
        (work / 'evidence.json').write_text(json.dumps(meta, indent=2) + '\n')
        work.rename(target)
        print(json.dumps(meta), flush=True)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('demos', type=Path)
    p.add_argument('out', type=Path)
    p.add_argument('--classpath', required=True)
    p.add_argument('--id', dest='ids', action='append', metavar='MATCH')
    args = p.parse_args()
    groups = []
    for name in ('samples', 'units'):
        with (ROOT / f'scripts/fixtures/battle/{name}.csv').open() as stream:
            groups.extend(csv.DictReader(stream))
    if args.ids:
        if set(args.ids) - {r['id'] for r in groups}:
            p.error('Unknown match ID')
        groups = [r for r in groups if r['id'] in args.ids]
    audits = runpy.run_path(str(ROOT / 'scripts/battle-tests/audits.py'))
    ledgers = audits['ledgers']()
    args.out.mkdir(parents=True, exist_ok=True)
    failures = []
    for row in groups:
        extras = [key for key, ids in ledgers.items() if row['id'] in ids]
        try:
            collect(args, row, extras)
        except (OSError, ValueError, subprocess.CalledProcessError) as exc:
            failures.append(f"{row['id']} {exc}")
            print(failures[-1], flush=True)
    if failures:
        raise SystemExit('\n'.join(failures))


if __name__ == '__main__':
    main()
