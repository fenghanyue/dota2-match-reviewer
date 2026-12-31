"""Compare cast upgrade flags with the roster's upgrade track at the packet tick.

Run with the original DEM directory, output TSV path and one or more directories
of compact exports. Read the DEM only when a registered diagnostic requests packet evidence.
"""
import argparse
from bisect import bisect_right
from collections import Counter
import csv
import json
import os
from pathlib import Path
import runpy
import subprocess
import tempfile

HERE = Path(__file__).resolve().parent
AUDITS = runpy.run_path(str(HERE / 'battle-tests/audits.py'))
RULES = {owner: runpy.run_path(str(folder / 'upgrade.py'))
         for owner, folder, _ in AUDITS['upgrades']()}
FIELDS = ['主英雄施放', '其他主体', '神杖标记', '魔晶标记', '双标记', '与当时相符',
          *(rule['COLUMN'] for rule in RULES.values()), '其他差异', '当时未知', '与终场不同']
if len(set(FIELDS)) != len(FIELDS):
    raise ValueError('Duplicate upgrade report column')


def parse_records(lines, match, ticks):
    records = {}
    for line in lines:
        sample, tick, slot, unit, *fields = line.split('\t')
        if sample != match or int(tick) not in ticks or not fields:
            raise ValueError(line)
        key = (int(tick), int(slot), int(unit))
        if key in records and records[key] != tuple(fields):
            raise ValueError(f'Conflicting observations for {key}')
        records[key] = tuple(fields)
    return records


def raw_choices(folder, sample, ticks, tmp, classpath=None, proof=None):
    """Collect all requested slots and ticks with one packet pass."""
    if classpath is None:
        deps = Path(os.environ['CLARITY_DEPS_DIR']).resolve() / '*'
        if not (tmp / 'io/github/fenghanyue/dotareplay/UpgradeAudit.class').exists():
            build = runpy.run_path(str(HERE / 'build-battle-audits.py'))['write']
            subprocess.run(['javac', '-proc:none', '--release', '17', '-encoding', 'UTF-8',
                            '-cp', deps, '-d', tmp, '@' + str(build(tmp))], check=True)
        classpath = str(tmp) + os.pathsep + str(deps)
    locate = runpy.run_path(str(HERE / 'export-battle-samples.py'))['locate']
    unpack = runpy.run_path(str(HERE / 'collect-battle-evidence.py'))['unpack']
    with tempfile.TemporaryDirectory(dir=tmp) as stage:
        demo = unpack(locate(folder, sample), Path(stage))
        result = subprocess.run(['java', '-Xmx1g', '-cp', classpath,
                                 'io.github.fenghanyue.dotareplay.UpgradeAudit', demo,
                                 *map(str, sorted(ticks))], stdout=subprocess.PIPE, text=True, check=True)
    records = parse_records(result.stdout.splitlines(), sample['id'], ticks)
    if proof:
        proof.mkdir(parents=True, exist_ok=True)
        with (proof / (sample['id'] + '.tsv')).open('x', encoding='utf8', newline='') as output:
            output.write(result.stdout)
    return records


def mask(scepter, shard):
    if scepter is None or shard is None:
        return None
    return 2 * (scepter != 'none') + 4 * (shard != 'none')


def measure(d, probe):
    tracks = d['aghChanges']
    ticks = [[row[0] for row in track] for track in tracks]
    for slot, track in enumerate(tracks):
        if (not track or ticks[slot] != sorted(set(ticks[slot]))
                or track[0][0] != d['startTick'] or track[-1][0] > d['endTick']
                or track[-1][1:] != d['aghanimUpgrades'][slot]):
            raise ValueError(f"Invalid upgrade track {d['id']} slot {slot}")
    counts, pending, details = Counter(), [], []
    for c in d['battle']['casts']:
        slot, tick, flags = c[2], c[8], c[10] & 6
        if slot < 0:
            counts['其他主体'] += 1
            continue
        counts['主英雄施放'] += 1
        counts['神杖标记'] += bool(flags & 2)
        counts['魔晶标记'] += bool(flags & 4)
        counts['双标记'] += flags == 6
        index = bisect_right(ticks[slot], tick) - 1
        now = mask(*tracks[slot][index][1:]) if index >= 0 else None
        final = mask(*d['aghanimUpgrades'][slot])
        if now is None:
            counts['当时未知'] += 1
            continue
        if final is not None and now != final:
            counts['与终场不同'] += 1
        if now == flags:
            counts['与当时相符'] += 1
        else:
            rule = RULES.get(d['heroNames'][slot])
            if rule and rule['needs_probe'](flags, now):
                pending.append((rule, c))
            else:
                counts['其他差异'] += 1
    if pending:
        raw = probe({c[8] for _, c in pending})
        for rule, c in pending:
            result = raw.get((c[8], c[2], c[5]))
            detail = rule['explain'](d, c, result)
            if detail is None:
                counts['其他差异'] += 1
            else:
                counts[rule['COLUMN']] += 1
                details.append(detail)
    return [d['id'], *[counts[k] for k in FIELDS], '|'.join(details) or '—']


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('dems', type=Path)
    p.add_argument('output', type=Path)
    p.add_argument('exports', type=Path, nargs='+')
    p.add_argument('--classpath', help='precompiled test observers, parser classes and Clarity dependencies')
    p.add_argument('--proof', type=Path, help='save the exact per-tick diagnostic rows used in this run')
    args = p.parse_args()
    with (HERE / 'fixtures/battle/samples.csv').open() as f:
        samples = {r['id']: r for r in csv.DictReader(f)}
    paths = [f for root in args.exports for f in root.glob('*.json')]
    if not paths or len(paths) != len({f.stem for f in paths}):
        p.error('Expected unique replay files')
    out = []
    with tempfile.TemporaryDirectory() as stage:
        for f in sorted(paths, key=lambda path: path.stem):
            with f.open(encoding='utf-8') as source:
                d = json.load(source)
            if d['id'] != f.stem or f.stem not in samples:
                raise ValueError(f'Unexpected match {f}')
            out.append(measure(d, lambda ticks: raw_choices(
                args.dems, samples[f.stem], ticks, Path(stage), args.classpath, args.proof)))
            del d
            print(f.stem, *out[-1][1:-1], flush=True)
    with args.output.open('w', encoding='utf-8', newline='') as f:
        w = csv.writer(f, delimiter='\t', lineterminator='\n')
        w.writerow(['比赛', *FIELDS, '待选技能@毫秒#录像帧'])
        w.writerows(out)


if __name__ == '__main__':
    main()
