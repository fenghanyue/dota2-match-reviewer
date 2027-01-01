"""Reproduce Io's sixteen early end times from entity HP, without replay JSON."""
import argparse
import csv
import os
from pathlib import Path
import runpy
import subprocess
import tempfile


HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[4]
ARCHIVE = runpy.run_path(str(ROOT / 'scripts/collect-battle-evidence.py'))
INPUT = ROOT / 'battle/heroes/wisp/health.tsv'
CLASS = 'io.github.fenghanyue.dotareplay.TetherHealthAudit'


def expected():
    with INPUT.open() as source:
        pairs = list(csv.DictReader(source, delimiter='\t'))
    refs = {}
    for name in ('samples', 'units', 'extra'):
        with (ROOT / f'scripts/fixtures/battle/{name}.csv').open() as listing:
            for row in csv.DictReader(listing):
                refs[row['id']] = row['sha256']
    return pairs, refs


def compile_reader(work, deps):
    subprocess.run(['bash', ROOT / 'parser/desktop-deps.sh', deps], check=True)
    subprocess.run(['javac', '--release', '17', '-proc:none', '-encoding', 'UTF-8',
                    '-J-XX:ActiveProcessorCount=1', '-J-Xmx88m', '-cp', deps / '*', '-d', work,
                    ROOT / 'parser/replay/ReplayFields.java', HERE / 'TetherHealthAudit.java'], check=True)


def observe(demos, work, deps, match, ref, rows):
    name = next((f for f in sorted(demos.glob(match + '*'))
                 if f.is_file() and ARCHIVE['digest'](f) == ref), None)
    if not name:
        raise FileNotFoundError(match + ' needs archive ' + ref)
    with tempfile.TemporaryDirectory(dir=work) as folder:
        dem = ARCHIVE['unpack'](name, Path(folder))
        targets = [r[k] for r in rows for k in ('tick', 'caster', 'target')]
        output = subprocess.check_output([
            'java', '-Xmx580m', '-XX:ActiveProcessorCount=1', '-XX:+UseSerialGC',
            '-cp', os.pathsep.join([str(work), str(deps / '*')]), CLASS, dem, *targets], text=True)
    return ''.join(match + ' ' + line + '\n' for line in output.splitlines())


def check(text, rows):
    seen = set()
    expected = {r['tick']: r for r in rows}
    if len(expected) != len(rows):
        raise ValueError('Repeated engagement')
    for line in text.splitlines():
        match, tick, caster, target, *values = line.split()
        before, a, old_caster, old_target, now, ms, caster_hp, target_hp = map(int, values)
        row = expected[tick]
        if tick in seen or [match, caster, target] != [row[k] for k in ('match', 'caster', 'target')]:
            raise ValueError('Wrong launch ' + line)
        if not (int(tick) <= before < now and a < ms and min(old_caster, old_target) > 0):
            raise ValueError('Missing positive HP ' + line)
        if not (min(caster_hp, target_hp) == 0 and ms == int(row['firstZero']) < int(row['modifierEnd'])):
            raise ValueError('Wrong end ' + line)
        seen.add(tick)
    if seen != set(expected):
        raise ValueError('Missing observations')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('demos', type=Path)
    parser.add_argument('--id', type=str)
    parser.add_argument('--out', type=Path)
    args = parser.parse_args()
    rows, refs = expected()
    matches = sorted({r['match'] for r in rows})
    if len(matches) != 6 or len(rows) != 16 or (args.id and args.id not in matches):
        raise ValueError('Unexpected corpus or match')
    if args.out:
        args.out.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as temp:
        work = Path(temp)
        deps = Path(os.environ.get('CLARITY_DEPS_DIR', work / 'deps'))
        compile_reader(work, deps)
        for match in matches:
            if args.id and args.id != match:
                continue
            group = [r for r in rows if r['match'] == match]
            data = observe(args.demos, work, deps, match, refs[match], group)
            if args.out:
                with (args.out / (match + '.txt')).open('x') as results:
                    results.write(data)
            check(data, group)
            print(data, end='', flush=True)


if __name__ == '__main__':
    main()
