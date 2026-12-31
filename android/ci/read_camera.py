"""Extract and validate the 180 Android 14 camera records in a complete workflow log."""
import argparse
from collections import defaultdict
from itertools import product
import json
import math
import re
import sys

sys.dont_write_bytecode = True
from read_benchmark import MATCHES, SAMPLE, TRIAL

CAMERA = 'INSTRUMENTATION_STATUS: camera='
SCALES = (2, 4, 8)
ROUNDS = (1, 2, 3)


def require(condition, message):
    if not condition:
        raise ValueError(message)


def check_trace(values, count=None):
    require(isinstance(values, list) and values and (not count or len(values) == count),
            'wrong number of samples')
    require(all(type(t) in (int, float) and math.isfinite(t) and t >= 0 for t in values),
            'invalid player timing')


def validate(rows):
    batches = defaultdict(list)
    signatures = {}
    for row in rows:
        cfg = row['config']
        trial = (cfg['id'], row['round'], row['variant'])
        identity = (row['sha256'], cfg['at'], cfg['x'], cfg['y'], row['webview'])
        require(signatures.setdefault(cfg['id'], identity) == identity, f'input changed in {trial}')
        require(re.fullmatch('[a-f0-9]{64}', row['sha256']), f'missing hash {trial}')
        require(type(cfg['all']) is bool and 0 < cfg['at'] and 0 <= cfg['x'] <= 32768
                and 0 <= cfg['y'] <= 32768, f'invalid camera {trial}')
        require(row['renderer'] > 0 and row['apkBytes'] > 0 and row['webview'], f'invalid app {trial}')
        require(math.isfinite(row['elapsedMs']) and row['elapsedMs'] > 0, f'bad duration {trial}')
        check_trace(row['costs'])
        require(len(row['pss']) == (3 if cfg['all'] else 1), f'incorrect memory coverage {trial}')
        for point in row['pss']:
            for field in ('appKiB', 'rendererKiB'):
                require(type(point[field]) is int and point[field] > 0, f'bad PSS {field} {trial}')
        for name in ('drag', 'jumps'):
            require((name in row) == cfg['all'], f'inconsistent seek coverage {trial}')
            if cfg['all']:
                check_trace(row[name], 100)
        batches[trial].append(row)
    expected = set(product(MATCHES, ROUNDS, ('old', 'new')))
    require(expected == batches.keys(), f'missing or extra camera trials {expected ^ batches.keys()}')
    for trial, group in batches.items():
        offset = trial[1] - 1
        order = SCALES[offset:] + SCALES[:offset]
        keys = [(r['config']['all'], r['config']['scale']) for r in group]
        require(keys == list(product((False, True), order)), f'camera coverage or order {trial}')
        require(len({r['renderer'] for r in group}) == 1, f'changed WebView renderer {trial}')


def read(log):
    meta, completed, rows = {}, set(), []
    for line in log:
        job = re.search(r'webview \(([0-9]+)\)', line)
        if not job:
            continue
        match = job[1]
        if marker := TRIAL.search(line):
            key = match, int(marker[2]), marker[3]
            require(match == marker[1] and key not in completed, 'repeated or misplaced trial')
            require(match not in meta, 'missing camera completion')
            meta[match] = dict(id=match, round=key[1], variant=key[2], apkBytes=int(marker[4]))
        elif match in meta:
            trial = meta[match]
            if sample := SAMPLE.search(line):
                if sample[2].startswith('replay sha256 '):
                    digest = sample[2].split()[-1]
                    require(trial.setdefault('sha256', digest) == digest, 'conflicting replay hash')
            if CAMERA in line:
                row = json.loads(line.split(CAMERA, 1)[1])
                require(row['round'] == trial['round'] and row['config']['id'] == match,
                        'mixed-up recordings')
                require('sha256' in trial, 'no verified import before camera test')
                rows.append({**row, **trial})
            elif 'INSTRUMENTATION_RESULT: result=PASS camera' in line:
                completed.add((match, trial['round'], trial['variant']))
                del meta[match]
    require(not meta and len(completed) == 30, 'incomplete instrumentation')
    validate(rows)
    return sorted(rows, key=lambda r: (r['id'], r['round'], r['variant']))


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('log')
    args = cli.parse_args()
    with open(args.log, encoding='utf8') as source:
        for sample in read(source):
            print(json.dumps(sample, separators=(',', ':')))
