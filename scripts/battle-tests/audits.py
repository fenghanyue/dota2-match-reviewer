"""Read raw-observer registrations without executing parser or player code."""
import csv
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[2]


def registrations():
    yield 'raw', json.loads(Path(__file__).with_name('audits.json').read_text(encoding='utf8'))
    for file in sorted((ROOT / 'battle').glob('*/*/audit/observer.json')):
        owner = file.parents[1].name
        data = json.loads(file.read_text(encoding='utf8'))
        if data.get('owner') != owner:
            raise ValueError(f'Invalid audit owner in {file}')
        yield owner, data


def ordered(field):
    seen = set()
    result = []
    for owner, data in registrations():
        for spec in data.get(field, []):
            if type(spec['order']) is not int or spec['order'] in seen:
                raise ValueError(f'Duplicate {field} position in {owner}')
            seen.add(spec['order'])
            if not re.fullmatch('[A-Z][A-Za-z0-9]+', spec['java']):
                raise ValueError(f'Invalid Java name for {owner}')
            result.append(spec)
    return sorted(result, key=lambda s: s['order'])


def observers():
    result = ordered('readers')
    seen = set()
    for item in result:
        key = item['name']
        if not re.fullmatch('[a-z][a-z0-9-]*', key) or key in seen:
            raise ValueError(f'Duplicate/invalid evidence stream {key!r}')
        seen.add(key)
    return result


def ledgers():
    result = {}
    for item in observers():
        if 'ledger' not in item:
            continue
        path = (ROOT / item['ledger']).resolve()
        if ROOT not in path.parents:
            raise ValueError('Evidence ledger must be inside the checkout')
        with path.open(encoding='utf8') as stream:
            rows = csv.reader(stream, delimiter='\t')
            next(rows)  # first row is the published column header
            result[item['name']] = {row[0] for row in rows if row}
    return result


def upgrades():
    for owner, declaration in registrations():
        if 'upgrade' not in declaration:
            continue
        name = declaration['upgrade']
        if not re.fullmatch('[A-Z][A-Za-z0-9]+', name):
            raise ValueError(f'Invalid upgrade reader for {owner}')
        directory, = (ROOT / 'battle').glob(f'*/{owner}/audit')
        for file in (directory / (name + '.java'), directory / 'upgrade.py'):
            if not file.is_file():
                raise ValueError(f'Missing {file}')
        yield owner, directory, name
