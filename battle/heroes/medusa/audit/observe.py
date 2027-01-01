"""Verify the frozen Medusa test input without loading either player or export."""
import argparse
import csv
import os
from pathlib import Path
import runpy
import subprocess
import tempfile


HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
ARCHIVE = runpy.run_path(str(ROOT / 'scripts/collect-battle-evidence.py'))
IDS = {'9168899845', '9169499955', '9165893347', '9170969872'}


def selected(lines):
    """Keep the whole serial, including HP changes before a modifier is removed."""
    keep = set()
    for line in lines:
        fields = line.split()
        if fields[1] == '+' and (int(fields[3]) >= 0 or fields[11] == 'CDOTA_Unit_Hero_Meepo'):
            keep.add(fields[5])
    for line in lines:
        fields = line.split()
        if fields[3 if fields[1] == 'hp' else 5] in keep:
            yield line


def capture(demos, work):
    deps = Path(os.environ.get('CLARITY_DEPS_DIR', work / 'deps'))
    subprocess.run(['bash', ROOT / 'parser/desktop-deps.sh', deps], check=True)
    subprocess.run(['javac', '--release', '17', '-proc:none', '-encoding', 'UTF-8',
                    '-cp', deps / '*', '-d', work, ROOT / 'parser/replay/ReplayFields.java',
                    HERE / 'StoneGazeAudit.java'], check=True)
    expected = {}
    for name in ('samples', 'units', 'extra'):
        with (ROOT / f'scripts/fixtures/battle/{name}.csv').open() as rows:
            for r in csv.DictReader(rows):
                expected[r['id']] = r['sha256']
    for mid in sorted(IDS):
        source = next((p for p in sorted(demos.glob(mid + '*'))
                       if p.is_file() and ARCHIVE['digest'](p) == expected[mid]), None)
        if not source:
            raise FileNotFoundError('Missing pinned archive ' + mid)
        with tempfile.TemporaryDirectory(dir=work) as folder:
            dem = ARCHIVE['unpack'](source, Path(folder))
            lines = subprocess.check_output([
                'java', '-Xmx640m', '-XX:+UseSerialGC', '-cp', os.pathsep.join([str(work), str(deps / '*')]),
                'io.github.fenghanyue.dotareplay.StoneGazeAudit', dem], text=True)
        for line in selected(lines.splitlines()):
            yield mid + ' ' + line + '\n'


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('demos', type=Path)
    cli.add_argument('--save', type=Path, help='write a separate observation for inspection')
    args = cli.parse_args()
    with tempfile.TemporaryDirectory() as directory:
        output = ''.join(capture(args.demos, Path(directory)))
    if args.save:
        with args.save.open('x', encoding='utf8') as target:
            target.write(output)
    elif output.encode() != (HERE / 'stone-gaze.txt').read_bytes():
        raise ValueError('Changed raw gaze observations')
    print('PASS', len(IDS), 'Medusa replays,', output.count('\n'), 'raw changes')
