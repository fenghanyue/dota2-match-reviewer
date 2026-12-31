"""Read complete, paired observations. Never fill in or discard trials."""
from collections import defaultdict
import gzip
from itertools import product
import json
from math import isfinite
from pathlib import Path
from statistics import median

ROOT = Path(__file__).resolve().parents[3]
IDS = ('9165034472', '9165559999', '9167618065', '9169723650', '9169499873')
ROUNDS = (1, 2, 3)
VERSIONS = ('baseline', 'new')


def check(condition, message):
    if not condition:
        raise ValueError(message)


def read(file):
    with (gzip.open if file.suffix == '.gz' else open)(file, 'rt', encoding='utf-8') as rows:
        return [json.loads(line) for line in rows]


def groups(rows, **dimensions):
    """Return each requested combination once with trials in round order."""
    result = defaultdict(dict)
    for row in rows:
        key = tuple(row[k] for k in dimensions)
        trial = row['round']
        check(type(trial) is int and trial in ROUNDS, f'invalid round {key} {trial}')
        check(trial not in result[key], f'duplicate trial {key} {trial}')
        result[key][trial] = row
    difference = set(product(*dimensions.values())) ^ result.keys()
    check(not difference, f'missing or extra groups {difference}')
    for key, trials in result.items():
        check(set(trials) == set(ROUNDS), f'incomplete trials {key}')
    return {k: [v[r] for r in ROUNDS] for k, v in result.items()}


def unique(values, label):
    first, *rest = values
    check(all(x == first for x in rest), f'inconsistent {label}')
    return first


def number(value, zero=False):
    check(type(value) in (int, float) and isfinite(value) and
          (value >= 0 if zero else value > 0), f'invalid metric {value!r}')
    return value


def p95(values):
    check(len(values), 'empty sample')
    return sorted(number(n, zero=True) for n in values)[len(values) * 95 // 100]


def middle(rows, key):
    value = key if callable(key) else lambda r: r[key]
    return median(number(value(r), zero=True) for r in rows)


def pair(old, new, digits=2, delta=True):
    left = f'{number(old, zero=True):,.{digits}f}'
    right = f'{number(new, zero=True):,.{digits}f}'
    pct = f' ({100 * (new / old - 1):+.1f}%)' if old and delta else ''
    return f'{left} → {right}{pct}'


def compare(a, b, key, unit=1, digits=2, delta=True):
    return pair(middle(a, key) / unit, middle(b, key) / unit, digits, delta)


def table(headings, rows):
    def line(values):
        check(len(values) == len(headings), 'incorrect column count')
        return '| ' + ' | '.join(map(str, values)) + ' |'
    return '\n'.join([line(headings), line(['---'] + ['---:'] * (len(headings) - 1)),
                      *(line(r) for r in rows)])
