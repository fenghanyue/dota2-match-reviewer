"""Check innate abilities against the selected heroes in a fixed raw replay set.

Run after export-battle-samples.py and measure-battle.cjs. Use the same
CLARITY_DEPS_DIR containing the pinned JARs and the same raw DEM directory.
"""
import argparse
import csv
import gzip
import json
import os
import runpy
import subprocess
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
AUDITS = runpy.run_path(str(HERE / 'battle-tests/audits.py'))
RAW = runpy.run_path(str(HERE / 'collect-battle-evidence.py'))
# A development sample for each of the 128 heroes, with extra matches
# for the passives that never appeared in the cast or hit reports.
SAMPLES = """9166189874 9166249995 9167659854 9166399965 9166399881 9166249993
9170099995 9167699957 9168299964 9169499955 9169039906 9169518298 9169526277
9169799833 9167599923 9168599952 9168899993 9167699873 9165034472 9165679289
9166159915 9169039960 9166249949 9166249957 9166599965 9167099856 9169799958""".split()
HEADER = ('比赛 内部名 所属英雄 首次采到毫秒 英雄句柄 技能句柄 最高等级 隐藏 '
          '首次对应状态毫秒 本人状态 序号数 层数变化 首次变化毫秒 最大层数 首次层数变化').split()


def read(file, key, sep='\t'):
    with file.open(encoding='utf-8') as f:
        return {row[key]: row for row in csv.DictReader(f, delimiter=sep)}


def diagnostics():
    readers = {row['name']: row for row in AUDITS['observers']()}
    samples = AUDITS['ledgers']()
    result = {}
    for source in sorted((HERE.parent / 'battle').glob('*/*/audit/innate.py')):
        case = runpy.run_path(str(source))
        key = case['STREAM']
        if key in result or samples[key] != set(case['MATCHES']) or len(samples[key]) != len(case['MATCHES']):
            raise ValueError(f'Duplicate or incomplete packet ledger {key}')
        probe = readers[key]['java']
        if not (source.parent / (probe + '.java')).is_file():
            raise ValueError(f'Missing owner probe {probe}')
        result[key] = {**case, 'java': probe}
    return result


def recorded(base, sample, stream):
    folder = base / sample['id']
    info = json.loads((folder / 'evidence.json').read_text(encoding='utf8'))
    archive = folder / (stream + '.gz')
    if (info['id'] != sample['id'] or info['dem'] != sample['sha256']
            or RAW['digest'](archive) != info['sha256'][archive.name]):
        raise ValueError(f'Unexpected evidence for {archive}')
    with gzip.open(archive, 'rt', encoding='utf8') as file:
        return file.read()


def compile_probes(stage):
    deps = str(Path(os.environ['CLARITY_DEPS_DIR']).resolve() / '*')
    sources = runpy.run_path(str(HERE / 'build-battle-audits.py'))['write'](stage)
    subprocess.run(['javac', '-proc:none', '--release', '17', '-encoding', 'UTF-8', '-cp', deps,
                    '-d', stage, '@' + str(sources)], check=True)
    return str(stage) + os.pathsep + deps


def main():
    special = diagnostics()
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('dems', type=Path)
    p.add_argument('report', type=Path)
    sources = p.add_mutually_exclusive_group()
    sources.add_argument('--raw', type=Path, help='Reuse a registered packet stream from collect-battle-evidence.py')
    sources.add_argument('--classpath', help='Precompiled test observers, parser classes and Clarity dependencies')
    modes = p.add_mutually_exclusive_group()
    for key, case in special.items():
        modes.add_argument('--' + key, action='store_const', dest='stream', const=key, help=case['HELP'])
    args = p.parse_args()
    selected = special.get(args.stream)
    if args.raw and not selected:
        p.error('--raw needs a registered packet stream')
    if not (args.raw or args.classpath or os.getenv('CLARITY_DEPS_DIR')):
        p.error('Set CLARITY_DEPS_DIR to the directory used by parser/export-replay.sh')
    locate = runpy.run_path(str(HERE / 'export-battle-samples.py'))['locate']
    samples = read(HERE / 'fixtures/battle/samples.csv', 'id', ',')
    if selected:
        args.report.mkdir(parents=True, exist_ok=True)
        probe, matches, params = selected['java'], selected['MATCHES'], []
    else:
        probe, matches = 'InnateAudit', SAMPLES
        inventory = read(args.report / 'inventory.tsv', '内部名')
        meta = json.loads((HERE / 'battle-behavior-7.42.json').read_text(encoding='utf-8'))
        keys = {k: inventory[k]['所属英雄'] for k, row in meta.items()
                if row[2] and inventory[k]['类型'] == '技能'}
        params = [k + '=' + hero for k, hero in sorted(keys.items())]
    output = []
    with tempfile.TemporaryDirectory() as tmp:
        if not args.raw:
            classes = args.classpath or compile_probes(Path(tmp))
        for match in matches:
            row = samples[match]
            if not selected and row['group'] in ('blind', 'confirmation', 'radius'):
                raise ValueError('Development replays only')
            if args.raw:
                text = recorded(args.raw, row, args.stream)
            else:
                with tempfile.TemporaryDirectory(dir=tmp) as stage:
                    demo = RAW['unpack'](locate(args.dems, row), Path(stage))
                    result = subprocess.run(['java', '-Xmx1g', '-cp', classes,
                                             'io.github.fenghanyue.dotareplay.' + probe, demo, *params],
                                            stdout=subprocess.PIPE, text=True, check=True)
                    text = result.stdout
            if selected:
                selected['save'](args.report, match, text)
                continue
            lines = [line.split('\t') for line in text.splitlines()]
            if not lines or any(len(r) != len(HEADER) or r[0] != match or keys.get(r[1]) != r[2]
                                for r in lines):
                raise ValueError(f'Unexpected result for match {match}')
            print(match, len(lines), 'innate abilities', flush=True)
            output.extend(lines)
    if selected:
        return
    if {r[1] for r in output} != set(keys):
        raise ValueError('Expected all innate definitions in sampled lineups')
    with (args.report / 'innates.tsv').open('w', encoding='utf-8', newline='') as f:
        writer = csv.writer(f, delimiter='\t', lineterminator='\n')
        writer.writerow(HEADER)
        writer.writerows(sorted(output))


if __name__ == '__main__':
    main()
