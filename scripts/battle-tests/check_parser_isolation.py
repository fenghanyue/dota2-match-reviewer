"""Reject direct Java references across owners. Optionally build a reduced
checkout in a temporary directory and compare one unaffected real export.

No source directory is moved or deleted. Use --without multiple times to
remove more than one owner from the test installation.
"""
import argparse
import csv
import filecmp
import hashlib
import json
import os
from pathlib import Path
import re
import runpy
import shutil
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[2]
BATTLE = ROOT / 'battle'
PACKAGE = 'io.github.fenghanyue.dotareplay.'
# Strings naming skills, modifiers or other heroes are evidence, not imports.
TOKENS = re.compile(r'//[^\n]*|/\*[\s\S]*?\*/|"""[\s\S]*?"""|"(?:[^"\\]|\\.)*"|'
                    r"'(?:[^'\\]|\\.)*'|([a-zA-Z_$][a-zA-Z_$0-9]*)")


def check_owners(folders):
    classes = {}
    owners = {}
    for folder in sorted(folders):
        for file in [*folder.glob('*.java'), *(folder / 'android').glob('*.java')]:
            other = classes.setdefault(file.stem, folder)
            if other != folder:
                raise ValueError(f'Duplicate class {file.stem} under {folder} and {other}')
            owners[file] = folder
    # A public adapter cannot link directly to a concrete provider either.
    for part in (ROOT / 'parser', ROOT / 'android/src', BATTLE / 'events'):
        for file in part.rglob('*.java'):
            owners[file] = None
    violations = []
    for file, folder in owners.items():
        for token in TOKENS.finditer(file.read_text(encoding='utf8')):
            name = token[1]
            if name in classes and classes[name] != folder:
                violations.append(f'{file} uses {name} from {classes[name]}')
    if violations:
        raise ValueError('\n'.join(violations))
    print(f'Checked {len(owners)} Java files, {len(classes)} owner classes', flush=True)


def fixture(match, directory):
    rows = []
    for group in ('samples', 'units', 'extra'):
        with (ROOT / f'scripts/fixtures/battle/{group}.csv').open() as stream:
            rows.extend(row for row in csv.DictReader(stream) if row['id'] == match)
    if len(rows) != 1:
        raise ValueError(f'Unknown replay {match}')
    locate = runpy.run_path(str(ROOT / 'scripts/export-battle-samples.py'))['locate']
    return locate(directory, rows[0])


def reduced_installation(args, owners, work):
    omitted = set(args.without)
    if omitted - owners.keys():
        raise ValueError(f'Unknown sources {sorted(omitted - owners.keys())}')
    # Copy the build entry points so __file__ resolves to the test tree,
    # and link only the sources that will be present in that tree.
    parser = work / 'parser'
    shutil.copytree(ROOT / 'parser', parser, ignore=shutil.ignore_patterns('__pycache__', '*.class'))
    target = work / 'battle'
    target.mkdir()
    (target / 'events').symlink_to(BATTLE / 'events', target_is_directory=True)
    for name, folder in owners.items():
        if name in omitted:
            continue
        link = target / folder.relative_to(BATTLE)
        link.parent.mkdir(exist_ok=True)
        link.symlink_to(folder, target_is_directory=True)
    classes = work / 'classes'
    classes.mkdir()
    deps = Path(os.getenv('CLARITY_DEPS_DIR') or work / 'deps').resolve()
    subprocess.run(['bash', parser / 'desktop-deps.sh', deps], check=True)
    build = runpy.run_path(str(parser / 'sources.py'))
    manifest = build['manifests']()
    if set(manifest) != owners.keys() - omitted:
        raise AssertionError('Reduced registration has missing or extra sources')
    inputs = build['write_args'](classes, tests=True)
    subprocess.run(['javac', '-J-XX:TieredStopAtLevel=1', '-proc:none', '--release', '17',
                    '-encoding', 'UTF-8', '-classpath', str(deps / '*'), '-d', classes, inputs],
                   check=True)
    cp = os.pathsep.join([str(classes), str(deps / '*')])
    for case in ('BattleOwnerTest', 'BattleInstallationTest', 'BattleRegistryTest', 'ReplayProfileTest'):
        subprocess.run(['java', '-ea', '-cp', cp, PACKAGE + case], check=True)
    result = dict(excluded=sorted(omitted), registered=len(manifest))
    if args.id:
        source = fixture(args.id, args.dems)
        raw = runpy.run_path(str(Path(__file__).with_name('export_batch.py')))['unpack'](source, work)
        dest = work / 'actual.json'
        baseline = args.reference / (args.id + '.json')
        subprocess.run(['java', '-XX:ActiveProcessorCount=2', '-Xmx1g', '-Dreplay.compact=true',
                        '-cp', cp, PACKAGE + 'ReplayExport', raw, dest],
                       stdout=subprocess.DEVNULL, check=True)
        if not filecmp.cmp(baseline, dest, shallow=False):
            raise AssertionError(f'{args.id} export changed with {sorted(omitted)} absent')
        result.update(id=args.id, bytes=dest.stat().st_size,
                      sha256=hashlib.sha256(dest.read_bytes()).hexdigest(), identical=True)
    print(json.dumps(result, sort_keys=True))


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--without', action='append', default=[])
    cli.add_argument('--dems', type=Path)
    cli.add_argument('--id')
    cli.add_argument('--reference', type=Path)
    args = cli.parse_args()
    if any((args.id, args.dems, args.reference)) and not all(
            (args.id, args.dems, args.reference, args.without)):
        cli.error('A replay comparison requires --id, --dems, --reference and --without')
    owners = {file.parent.name: file.parent for file in BATTLE.glob('*/*/manifest.json')}
    check_owners(owners.values())
    if args.without:
        with tempfile.TemporaryDirectory() as temp:
            reduced_installation(args, owners, Path(temp))


if __name__ == '__main__':
    main()
