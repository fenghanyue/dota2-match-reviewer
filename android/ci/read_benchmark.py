"""Read the complete 'gh run view --log' output from benchmark_import.sh as JSONL."""
import argparse
import json
import re

MATCHES = {'9165034472', '9165559999', '9167618065', '9169723650', '9169499873'}


def read(log, compare):
    trials = {}
    current = {}
    for line in log:
        job = re.search(r'webview \(([0-9]+)\)', line)
        if not job:
            continue
        match = job[1]
        marker = re.search(r'MEASURE id=(\d+) round=(\d+) variant=(\w+) bytes=(\d+)', line)
        if marker:
            key = (match, int(marker[2]), marker[3])
            if match != marker[1] or key in trials:
                raise ValueError(f'Invalid trial {line}')
            trials[key] = current[match] = dict(id=match, round=int(marker[2]), variant=marker[3],
                                                 apkBytes=int(marker[4]))
            continue
        event = re.search(r'ReplayTest: (\d+)ms (.+?) pss=(\d+)KiB', line)
        if not event or match not in current:
            continue
        elapsed, message, pss = int(event[1]), event[2], int(event[3])
        trial = current[match]
        if message == "start DEM":
            trial['startMs'] = elapsed
        elif message == 'published ' + match:
            trial['publishedMs'] = elapsed
        elif message.startswith('validate '):
            trial['replayBytes'] = int(message.split()[-1])
        elif message.startswith('replay sha256 '):
            trial['sha256'] = message.split()[-1]
        elif ready := re.match(r'ready in (\d+)ms ', message):
            trial['readyMs'] = int(ready[1])
        elif play := re.search(r'PASS updates=(\d+) median\(ms\)=([\d.]+) p95\(ms\)=([\d.]+) updates/s=([\d.]+)', message):
            trial.update(updates=int(play[1]), frameMedianMs=float(play[2]), frameP95Ms=float(play[3]),
                         updatesPerSecond=float(play[4]), playbackPssKiB=pss)
    versions = ['old', 'new'] if compare else ['old']
    expected = {(i, r, v) for i in MATCHES for r in range(1, 4) for v in versions}
    if trials.keys() != expected:
        raise ValueError(f'Unexpected or missing trials {expected ^ trials.keys()}')
    for key, trial in trials.items():
        trial['importMs'] = trial['publishedMs'] - trial['startMs']
        if trial['importMs'] <= 0 or trial['readyMs'] <= 0 or trial['updates'] <= 0:
            raise ValueError(f'Invalid measurement {key}')
        reference = trials[key[0], 1, 'old']
        if (not re.fullmatch('[0-9a-f]{64}', trial['sha256']) or
                any(trial[k] != reference[k] for k in ('replayBytes', 'sha256'))):
            raise ValueError(f'Export changed in {key}')
    return [trials[key] for key in sorted(trials)]


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('log')
    parser.add_argument('--compare', action='store_true')
    args = parser.parse_args()
    with open(args.log, encoding='utf8') as log:
        for row in read(log, args.compare):
            print(json.dumps(row, separators=(',', ':')))
