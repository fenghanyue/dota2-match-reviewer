"""Verify the independent parser passes against the archived corpus and player inputs."""
import argparse
import csv
import json
import math
from pathlib import Path
import re
import sys

sys.dont_write_bytecode = True
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[3] / 'scripts/battle-tests/regression'))
from corpus import manifest, require, sha
from reference import CUE, CUE_INPUTS

OUT = HERE.parent / 'results'
PASSES = ('stage9h', 'stage9i')


def inspect(records, build, catalog, work=None):
    checked = {}
    fields = {'id', 'build', 'archive', 'bytes', 'sha256', 'elapsed', 'cpu', 'peakKiB', 'equal'}
    for row in records:
        require(isinstance(row, dict) and set(row) == fields, 'unexpected columns')
        key = row['id']
        require(key in catalog and key not in checked, f'unknown or repeated match {key}')
        require(row['build'] == build and row['archive'] == catalog[key][1], f'wrong input {key}')
        require(re.fullmatch('[0-9a-f]{64}', row['sha256']), f'invalid hash {key}')
        for name in ('bytes', 'peakKiB', 'cpu', 'elapsed'):
            x = row[name]
            types = (int,) if name in ('bytes', 'peakKiB') else (int, float)
            require(type(x) in types and math.isfinite(x) and x > 0, f'invalid {key} {name}')
        # The first build finished this export before its baseline job. Keep
        # the original null flag. Check the subsequent byte comparison below.
        deferred = (build, key) == ('stage9h', '9169591961')
        expected = None if deferred else key != CUE
        require(row['equal'] is expected, f'baseline comparison {key}')
        if deferred:
            require(row['sha256'] == 'a0aefd7667cc0df7933f012b9b8b975ed8443dd4088eb2cf9b3c19e273d0eea4',
                    'unexpected early export')
        if key == CUE:
            require(row['sha256'] == CUE_INPUTS[1], f'wrong corrected export {key}')
        checked[key] = row['bytes'], row['sha256']
        if work:
            filename = key + '.json'
            for folder in ('matrix-' + build, 'exported', 'before-control' if key == CUE else 'before'):
                candidate = work / folder / filename
                require((candidate.stat().st_size, sha(candidate)) == checked[key],
                        f'output differs {folder}/{key}')
    require(checked.keys() == catalog.keys(), f'incomplete {build}')
    return checked


def compare(folder, work):
    catalog = manifest()
    passes = []
    for build in PASSES:
        file = folder / f'matrix-{build}.jsonl'
        with file.open(encoding='utf8') as f:
            passes.append(inspect(map(json.loads, f), build, catalog, work))
    require(passes[0] == passes[1], 'exports changed across parser passes')
    if work is None:
        with (folder / 'games.tsv').open(encoding='utf8') as f:
            rows = list(csv.DictReader(f, delimiter='\t'))
        require(len(rows) == len(catalog), 'wrong number of player inputs')
        for row in rows:
            key = row['match']
            require((row['group'], row['rawSha256']) == catalog.pop(key), f'player input {key}')
            require(passes[1][key] == (int(row['exportedBytes']), row['exportedHash']),
                    f'player read a different export {key}')
            same = row['beforeHash'] == row['exportedHash']
            delta = int(row['exportedBytes']) - int(row['beforeBytes'])
            require(same == (key != CUE) and delta == (0 if same else -13), f'byte change {key}')
            if key == CUE:
                require(row['beforeHash'] == CUE_INPUTS[0], 'original Phoenix hash')
        require(not catalog, 'missing player input')
    print('PASS two complete parser runs, 165 identical player inputs, 164 unchanged, one Phoenix control')


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('--work', type=Path, help='check the original JSON files and logs, before archiving')
    options = args.parse_args()
    compare(options.work / 'logs' if options.work else OUT, options.work)
