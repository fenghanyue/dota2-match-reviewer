"""Check innate abilities against the selected heroes in a fixed raw replay set.

Run after export-battle-samples.py and measure-battle.cjs. Use the same
CLARITY_DEPS_DIR containing the pinned JARs and the same raw DEM directory.
"""
import argparse
import csv
import json
import os
import runpy
import subprocess
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
PARSER = HERE.parent / 'parser'
# A development sample for each of the 128 heroes, with extra matches
# for the passives that never appeared in the cast or hit reports.
SAMPLES = """9166189874 9166249995 9167659854 9166399965 9166399881 9166249993
9170099995 9167699957 9168299964 9169499955 9169039906 9169518298 9169526277
9169799833 9167599923 9168599952 9168899993 9167699873 9165034472 9165679289
9166159915 9169039960 9166249949 9166249957 9166599965 9167099856 9169799958""".split()
EDDA = '9166189909 9166249957 9166249995 9166522882 9166799954 9167091610 9167599490 9169039906 9169199981'.split()
HEADER = ('比赛 内部名 所属英雄 首次采到毫秒 英雄句柄 技能句柄 最高等级 隐藏 '
          '首次对应状态毫秒 本人状态 序号数 层数变化 首次变化毫秒 最大层数 首次层数变化').split()


def read(file, key, sep='\t'):
    with file.open(encoding='utf-8') as f:
        return {row[key]: row for row in csv.DictReader(f, delimiter=sep)}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('dems', type=Path)
    p.add_argument('report', type=Path)
    p.add_argument('--edda', action='store_true', help='Read packet changes for all nine Winter Wyvern matches into a separate directory')
    args = p.parse_args()
    if not os.getenv('CLARITY_DEPS_DIR'):
        p.error('Set CLARITY_DEPS_DIR to the directory used by parser/export-replay.sh')
    deps = Path(os.environ['CLARITY_DEPS_DIR']).resolve() / '*'
    locate = runpy.run_path(str(HERE / 'export-battle-samples.py'))['locate']
    samples = read(HERE / 'fixtures/battle/samples.csv', 'id', ',')
    if args.edda:
        args.report.mkdir(parents=True, exist_ok=True)
        probe, matches, params = 'EddaAudit', EDDA, []
    else:
        probe, matches = 'InnateAudit', SAMPLES
        inventory = read(args.report / 'inventory.tsv', '内部名')
        meta = json.loads((HERE / 'battle-behavior-7.42.json').read_text(encoding='utf-8'))
        keys = {k: inventory[k]['所属英雄'] for k, row in meta.items()
                if row[2] and inventory[k]['类型'] == '技能'}
        params = [k + '=' + hero for k, hero in sorted(keys.items())]
    output = []
    with tempfile.TemporaryDirectory() as tmp:
        sources = [PARSER / (k + '.java') for k in ['ReplayExport', 'FrameDelta']]
        sources.extend(sorted(PARSER.glob('Battle*.java')))
        subprocess.run(['javac', '-proc:none', '-cp', deps, '-d', tmp, *sources,
                        HERE / (probe + '.java')], check=True)
        demo = Path(tmp) / 'sample.dem'
        for match in matches:
            row = samples[match]
            if not args.edda and row['group'] in ('blind', 'confirmation', 'radius'):
                raise ValueError('Development replays only')
            src = locate(args.dems, row)
            # The .bz2 samples in this panel use the Zstandard file signature.
            with demo.open('wb') as f:
                subprocess.run(['zstd', '-qdc', src], stdout=f, check=True)
            result = subprocess.run(['java', '-Xmx1g', '-cp', tmp + os.pathsep + str(deps),
                                     'io.github.fenghanyue.dotareplay.' + probe, demo, *params],
                                    stdout=subprocess.PIPE, text=True, check=True)
            demo.unlink()
            lines = [line.split('\t') for line in result.stdout.splitlines()]
            if args.edda:
                if not lines or any(len(r) != 17 or r[0] != match for r in lines):
                    raise ValueError(f'Unexpected packet changes for match {match}')
                (args.report / (match + '.tsv')).write_text(result.stdout, encoding='utf-8')
                print(match, len(lines), 'Wyvern changes', flush=True)
                continue
            if not lines or any(len(r) != len(HEADER) or r[0] != match or keys.get(r[1]) != r[2]
                                for r in lines):
                raise ValueError(f'Unexpected result for match {match}')
            print(match, len(lines), 'innate abilities', flush=True)
            output.extend(lines)
    if args.edda:
        return
    if {r[1] for r in output} != set(keys):
        raise ValueError('Expected all innate definitions in sampled lineups')
    with (args.report / 'innates.tsv').open('w', encoding='utf-8', newline='') as f:
        writer = csv.writer(f, delimiter='\t', lineterminator='\n')
        writer.writerow(HEADER)
        writer.writerows(sorted(output))


if __name__ == '__main__':
    main()
