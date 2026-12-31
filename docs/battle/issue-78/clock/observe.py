"""Read clock observations from the two earlier commits with their original Java sources."""
from hashlib import sha256
import json
import os
from pathlib import Path
import runpy
import subprocess
from tempfile import TemporaryDirectory

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[3]
ORIGINAL = '16ca868eefd3636d6314179ce1cbf830dcebe9c5'
BEFORE = '13d3fb0411a32e19add21643a75953ef4d528b49'
AUDIT = runpy.run_path(str(ROOT / 'scripts/audit-battle-innates.py'))
LOCATE = runpy.run_path(str(ROOT / 'scripts/export-battle-samples.py'))['locate']
SAMPLES = AUDIT['read'](ROOT / 'scripts/fixtures/battle/samples.csv', 'id', ',')
INVENTORY = ROOT / 'docs/battle/7.42/inventory.tsv'


def git(*args):
    return subprocess.check_output(['git', *args], cwd=ROOT)


def params():
    inv = AUDIT['read'](INVENTORY, '内部名')
    meta = json.loads((ROOT / 'scripts/battle-behavior-7.42.json').read_bytes())
    return sorted(f"{k}={inv[k]['所属英雄']}" for k, row in meta.items()
                  if row[2] and inv[k]['类型'] == '技能')


def sources(rev, directory):
    files = ['parser/ReplayExport.java', 'parser/FrameDelta.java']
    listing = git('ls-tree', '-r', '--name-only', rev, 'parser').decode().splitlines()
    files.extend(name for name in listing if name.startswith('parser/Battle') and name.endswith('.java'))
    files.append('scripts/InnateAudit.java')
    for name in files:
        target = directory / Path(name).name
        target.write_bytes(git('show', rev + ':' + name))
        yield target


def instrument(revision, demo, skills, directory):
    dest = directory / revision
    dest.mkdir()
    deps = str(Path(os.environ['CLARITY_DEPS_DIR']).resolve() / '*')
    subprocess.run(['javac', '-J-XX:ActiveProcessorCount=1', '-J-Xmx384m', '-proc:none', '-cp', deps, '-d', dest,
                    *sources(revision, dest), HERE / 'ClockProbe.java'], check=True)
    job = subprocess.run([
        'java', '-XX:ActiveProcessorCount=1', '-Xmx1g', '-Dskills=' + ','.join(sorted(skills)),
        '-cp', str(dest) + os.pathsep + deps, 'io.github.fenghanyue.dotareplay.ClockProbe',
        demo, *params()
    ], check=True, capture_output=True, text=True)
    return (job.stdout.splitlines(),
            [line for line in job.stderr.splitlines() if line.startswith('EVIDENCE\t')])


def measurements(match, skills, directory):
    if match not in AUDIT['SAMPLES']:
        raise ValueError('Unknown clock recording ' + match)
    with TemporaryDirectory() as stage:
        root = Path(stage)
        demo = AUDIT['RAW']['unpack'](LOCATE(directory, SAMPLES[match]), root)
        return {version: instrument(version, demo, skills, root) for version in (ORIGINAL, BEFORE)}


def audit_digest():
    hashes = {sha256(git('show', version + ':scripts/InnateAudit.java')).hexdigest()
              for version in (ORIGINAL, BEFORE)}
    if len(hashes) != 1:
        raise ValueError('Different innate observers')
    return hashes.pop()
