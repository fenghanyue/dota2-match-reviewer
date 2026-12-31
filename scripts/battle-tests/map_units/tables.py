"""Fixed table formats, column positions and checks on independent evidence files."""
import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
FIXTURES = ROOT / 'scripts/fixtures/battle'
BASE = ROOT / 'docs/battle/7.42'
SCHEMA = {name: columns for name, *columns in csv.reader(
    Path(__file__).with_name('columns.tsv').read_text(encoding='utf8').splitlines(), delimiter='\t')}


def read(path):
    with path.open(encoding='utf-8', newline='') as f:
        return list(csv.DictReader(f, delimiter=',' if path.suffix == '.csv' else '\t'))


def index(records, key='比赛'):
    table = {r[key]: r for r in records}
    if len(table) != len(records):
        raise ValueError(f'Duplicate {key}')
    return table


def test(folder, mid):
    status, match, line = (folder / (mid + '.pass')).read_text().strip().split(' ', 2)
    if (status, match) != ('PASS', mid):
        raise ValueError(f'{mid} invalid result in {folder}')
    return json.loads(line)


def write(folder, name, columns, rows):
    header = columns.split()
    with (folder / (name + '.tsv')).open('w', newline='', encoding='utf-8') as f:
        writer = csv.writer(f, delimiter='\t', lineterminator='\n')
        writer.writerow(header)
        for row in rows:
            if len(row) != len(header):
                raise ValueError(f'{name} invalid row for {row[0]}')
            # Last column is descriptive. Keep TSVs readable in a diff
            # when no extra detail is available for an observation.
            writer.writerow([*row[:-1], '—' if row[-1] == '' else row[-1]])
    print(name, len(rows))
