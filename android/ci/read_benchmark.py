"""Read the complete 'gh run view --log' output from benchmark_import.sh as JSONL."""
import argparse
import json
import re

MATCHES = {'9165034472', '9165559999', '9167618065', '9169723650', '9169499873'}
TRIAL = re.compile(r'MEASURE id=(\d+) round=(\d+) variant=(\w+) bytes=(\d+)')
SAMPLE = re.compile(r'ReplayTest: (\d+)ms (.+?) pss=(\d+)KiB')
PEAK = re.compile(r'INSTRUMENTATION_RESULT: result=PASS sample peak PSS (\d+) KiB')
PLAY = re.compile(r'PASS updates=(\d+) median\(ms\)=([\d.]+) p95\(ms\)=([\d.]+) updates/s=([\d.]+)')


def record(trial, field, value):
    # The driver and the complete logcat dump can report the same event.
    if trial.setdefault(field, value) != value:
        raise ValueError(f'Conflicting {field} for {trial["id"]} round {trial["round"]}')


def observe(trial, line):
    # The import and WebView use separate instrumentation processes, in that order.
    if peak := PEAK.search(line):
        field = 'importPeakSamplePssKiB' if 'importPeakSamplePssKiB' not in trial else 'pagePeakSamplePssKiB'
        record(trial, field, int(peak[1]))
        return
    event = SAMPLE.search(line)
    if not event:
        return
    elapsed, message, pss = int(event[1]), event[2], int(event[3])
    if message == "start DEM":
        record(trial, 'startMs', elapsed)
    elif message == 'published ' + trial['id']:
        record(trial, 'publishedMs', elapsed)
    elif message.startswith('validate '):
        record(trial, 'replayBytes', int(message.split()[-1]))
    elif message.startswith('replay sha256 '):
        record(trial, 'sha256', message.split()[-1])
    elif ready := re.match(r'ready in (\d+)ms ', message):
        record(trial, 'readyMs', int(ready[1]))
    elif re.search(r'\bPASS .+? 8x all \d+\b', message):
        trial['zoom8All'] = {}
    elif play := PLAY.search(message):
        # Preserve the second playback under its own zoom and filter configuration.
        dest = trial.get('zoom8All', trial)
        for name, value in dict(updates=int(play[1]), frameMedianMs=float(play[2]),
                                frameP95Ms=float(play[3]), updatesPerSecond=float(play[4]),
                                playbackPssKiB=pss).items():
            record(dest, name, value)


def validate_playback(sample, key):
    if (sample.get('updates', 0) <= 0 or sample.get('updatesPerSecond', 0) <= 0
            or sample.get('frameP95Ms', -1) < sample.get('frameMedianMs', 0)):
        raise ValueError(f'Invalid playback {key}')


def read(log, compare):
    trials = {}
    current = {}
    for line in log:
        job = re.search(r'webview \(([0-9]+)\)', line)
        if not job:
            continue
        match = job[1]
        if marker := TRIAL.search(line):
            key = (match, int(marker[2]), marker[3])
            if match != marker[1] or key in trials:
                raise ValueError(f'Invalid trial {line}')
            trials[key] = current[match] = dict(id=match, round=int(marker[2]), variant=marker[3],
                                                 apkBytes=int(marker[4]))
        elif match in current:
            observe(current[match], line)
    versions = ['old', 'new'] if compare else ['old']
    expected = {(i, r, v) for i in MATCHES for r in range(1, 4) for v in versions}
    if trials.keys() != expected:
        raise ValueError(f'Unexpected or missing trials {expected ^ trials.keys()}')
    for key, trial in trials.items():
        required = {'startMs', 'publishedMs', 'readyMs', 'importPeakSamplePssKiB', 'pagePeakSamplePssKiB',
                    'replayBytes', 'sha256'}
        if required - trial.keys():
            raise ValueError(f'Missing measurements {required - trial.keys()} for {key}')
        trial['importMs'] = trial['publishedMs'] - trial['startMs']
        if any(trial[k] <= 0 for k in ('importMs', 'readyMs', 'apkBytes', 'replayBytes',
                                       'importPeakSamplePssKiB', 'pagePeakSamplePssKiB')):
            raise ValueError(f'Invalid measurement {key}')
        validate_playback(trial, key)
        if 'zoom8All' in trial:
            validate_playback(trial['zoom8All'], key)
        reference = trials[key[0], 1, 'old']
        if (not re.fullmatch('[0-9a-f]{64}', trial['sha256']) or
                any(trial[k] != reference[k] for k in ('replayBytes', 'sha256'))):
            raise ValueError(f'Export changed in {key}')
        if ('zoom8All' in trial) != ('zoom8All' in reference):
            raise ValueError(f'Playback coverage changed in {key}')
    return [trials[key] for key in sorted(trials)]


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('log')
    parser.add_argument('--compare', action='store_true')
    args = parser.parse_args()
    with open(args.log, encoding='utf8') as log:
        for row in read(log, args.compare):
            print(json.dumps(row, separators=(',', ':')))
