"""Replay real offline timings after changing exactly one condition at a time."""

import copy
import gzip
import json
import sys
from pathlib import Path

from offline import check

path = Path(sys.argv[1])
data = json.loads(gzip.decompress(path.read_bytes()))
check(data)
count = 0


def reject(*args):
    global count
    broken = copy.deepcopy(data)
    node = broken
    for key in args[:-2]:
        node = node[key]
    field, value = args[-2:]
    if node[field] == value:
        raise AssertionError(('unchanged', args))
    node[field] = value
    try:
        check(broken)
    except ValueError:
        count += 1
        return
    raise AssertionError(('accepted', args))


reject('ringmaster', 'config', 'cpuAffinity', [0, 1])
reject('sniper', 'config', 'before', 'older')
reject('sniper', 'config', 'commands', 'before', 0, -1, 'ringmaster')
reject('ringmaster', 'rounds', 5, 'trial', 1)
reject('sniper', 'rounds', 2, 'variant', 'before')
reject('sniper', 'rounds', 1, 'cpuSeconds', float('inf'))
reject('sniper', 'rounds', 1, 'wallSeconds', -1)
reject('ringmaster', 'rounds', 1, 'missing', 1)
reject('sniper', 'rounds', 0, 'planSha256', 'f' * 64)
reject('sniper', 'medians', 'current', 'medianCpuSeconds', 0.0)
sample = ('sniper', 'samples', 4)
reject(*sample, 'results', [])
reject(*sample, 'jobs', 0, 'ids', ['123'])
reject(*sample, 'summary', 'cpu', 'complete', False)
reject(*sample, 'summary', 'cpu', 'childSystemTicks', -1)
job = (*sample, 'results', 0)
reject(*job, 'command', ['node', 'bad.cjs'])
reject(*job, 'status', 'skipped')
reject(*job, 'code', 1)
reject(*job, 'key', 'incorrect-job')
reject(*job, 'seconds', 0.0)
reject(*job, 'cpu', 'runnerUserUs', 10**9)
print(f'PASS {count} corruptions rejected')
