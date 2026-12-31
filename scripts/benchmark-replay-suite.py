"""Run paired Linux exports of the five pinned replays with and without timing.

Use the same CPU affinity and an idle host. Compilation and decompression
are outside the timed interval. Each measurement uses a fresh JVM.
"""
import argparse
import csv
import gzip
import json
import os
from pathlib import Path
import runpy
import subprocess
import tempfile

SCRIPTS = Path(__file__).resolve().parent
ROOT = SCRIPTS.parent
INPUT = runpy.run_path(str(SCRIPTS / 'export-battle-samples.py'))
BATCH = runpy.run_path(str(SCRIPTS / 'battle-tests/export_batch.py'))
PROFILE = runpy.run_path(str(SCRIPTS / 'battle-tests/parser_profile.py'))
BENCH = BATCH['BENCH']
MATCHES = ('9165034472', '9165559999', '9167618065', '9169723650', '9169499873')


def sequence(round_number):
    # Each variant goes first, second and third once per three rounds.
    variants = ['baseline', 'new', 'profile']
    offset = (round_number - 1) % len(variants)
    return variants[offset:] + variants[:offset]


def roster(output):
    # Compact files put the roster next to the clock. Read after timing and
    # leave the full frame stream on disk between trials.
    with output.open("rb") as stream:
        header = stream.read(4096)
    _, key, block = header.partition(b'"heroNames":')
    roster, bracket, _ = block.partition(b']')
    if not key or not bracket:
        raise ValueError('Missing compact roster in ' + str(output))
    names = json.loads(roster + bracket)
    if not isinstance(names, list) or len(names) != 10 or any(not isinstance(k, str) or not k for k in names):
        raise ValueError('Unexpected roster in ' + str(output))
    return names


def run(args, temp):
    manifests = {p.parent.name for p in (ROOT / 'battle').glob('*/*/manifest.json')}
    rows = {}
    for group in ('samples', 'units', 'extra'):
        with INPUT['MANIFEST'].with_name(group + '.csv').open() as f:
            rows.update({r['id']: r for r in csv.DictReader(f)})
    inputs = {k: INPUT['locate'](args.dems, rows[k]) for k in MATCHES}
    deps = Path(os.environ.get('CLARITY_DEPS_DIR') or temp / 'deps').resolve()
    subprocess.run(['bash', ROOT / 'parser/desktop-deps.sh', deps], check=True)
    jars = str(deps / '*')
    for tag, repo in [('baseline', args.baseline), ('new', ROOT)]:
        (temp / tag).mkdir()
        BENCH['compile_exporter'](repo / 'parser', temp / tag, jars)
    args.output.mkdir(parents=True, exist_ok=True)
    with (args.output / 'rounds.jsonl').open('x') as records:
        for match, archive in inputs.items():
            with tempfile.TemporaryDirectory(dir=temp) as path:
                work = Path(path)
                raw = BATCH['unpack'](archive, work)
                first = None
                for number in range(1, args.rounds + 1):
                    for position, build in enumerate(sequence(number), 1):
                        profile = work / 'modules.json' if build == 'profile' else None
                        classes = temp / ('new' if profile else build)
                        target = work / 'output.json'
                        trial = BENCH['measure'](classes, jars, raw, target, True, profile)
                        row = dict(id=match, archive=rows[match]['sha256'], round=number,
                                   position=position, build=build, roster=roster(target), **trial)
                        if profile:
                            data = json.loads(profile.read_text(encoding='utf8'))
                            name = f'{match}-{number}.json.gz'
                            (args.output / name).write_bytes(gzip.compress(profile.read_bytes(), mtime=0))
                            row['profile'] = name
                            PROFILE['validate'](data, manifests)
                        print(json.dumps(row), file=records, flush=True)
                        print(match, number, build, trial['elapsed'], 's', flush=True)
                        if first is None:
                            first = trial['sha256']
                        if trial['sha256'] != first:
                            raise ValueError(f'Different replay bytes at {match} round {number} {build}')


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('baseline', type=Path)
    cli.add_argument('dems', type=Path)
    cli.add_argument('output', type=Path)
    cli.add_argument('--rounds', default=3, type=int)
    options = cli.parse_args()
    if options.rounds < 3:
        cli.error('Use at least three rounds')
    if (options.output / 'rounds.jsonl').exists():
        cli.error('Choose an output directory without existing results')
    with tempfile.TemporaryDirectory() as work:
        run(options, Path(work))
