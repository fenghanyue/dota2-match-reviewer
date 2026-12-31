"""Compare selected rows of the published upgrade table with the exported packet timeline."""
import csv
import json
from pathlib import Path
import runpy
import sys

ROOT = Path(__file__).resolve().parents[2]
AUDIT = runpy.run_path(str(ROOT / 'scripts/audit-battle-upgrades.py'))


def observations():
    by_match, seen = {}, set()
    for rule in AUDIT['RULES'].values():
        for match, line in rule['observations']():
            identity = tuple(line.split('\t')[:4])
            if identity in seen:
                raise AssertionError(f'Duplicate upgrade observation {identity}')
            seen.add(identity)
            by_match.setdefault(match, []).append(line)
    return by_match


def expected():
    with (ROOT / 'docs/battle/7.42/upgrades.tsv').open(encoding='utf8') as stream:
        table = csv.reader(stream, delimiter='\t')
        if next(table) != ['比赛', *AUDIT['FIELDS'], '待选技能@毫秒#录像帧']:
            raise ValueError('Upgrade table columns differ')
        rows = list(table)
    with (ROOT / 'scripts/fixtures/battle/samples.csv').open(encoding='utf8') as stream:
        matches = [row['id'] for row in csv.DictReader(stream)]
    if sorted(row[0] for row in rows) != sorted(matches):
        raise ValueError('Missing, repeated or unrelated row in upgrades.tsv')
    return {row[0]: row for row in rows}


def measure(file, lines):
    with file.open(encoding='utf8') as stream:
        data = json.load(stream)
    if data['id'] != file.stem:
        raise ValueError(f'Wrong recording {file}')
    requested = set()

    def probe(ticks):
        requested.update(ticks)
        return AUDIT['parse_records'](lines, file.stem, ticks)

    row = list(map(str, AUDIT['measure'](data, probe)))
    if requested != {int(line.split('\t')[1]) for line in lines}:
        raise AssertionError(f'{file.stem}: requested raw ticks differ')
    return row


def check(files):
    ledger, raw = expected(), observations()
    if not files or len(set(f.stem for f in files)) != len(files):
        raise ValueError('Pass one or more distinct replay exports')
    if not raw.keys() <= ledger.keys():
        raise AssertionError('Evidence for an unknown recording')
    for file in files:
        wanted = ledger[file.stem]
        result = measure(file, raw.get(file.stem, []))
        if result != wanted:
            raise AssertionError((file.stem, wanted, result))
        print('PASS', *result, flush=True)


if __name__ == '__main__':
    check([Path(file) for file in sys.argv[1:]])
