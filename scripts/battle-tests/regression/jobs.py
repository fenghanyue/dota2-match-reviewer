"""Tie each original result to its plan entry, samples and unmodified exit status."""
import hashlib
import json
import math
from collections import Counter

from corpus import load, manifest, require, sha

STAGES = ('offline', 'real', 'raw', 'historical', 'page', 'library')
VARIANTS = ('before', 'exported')
OUTCOMES = ('passed', 'failed', 'missing')


def seconds(value, label):
    require(math.isfinite(value) and value >= 0, f'invalid {label} time')
    return value


def clock(cpu):
    require(cpu['complete'] and cpu['ticksPerSecond'] > 0, 'missing CPU clock')
    for mode in ('User', 'System'):
        direct = seconds(cpu['runner' + mode + 'Us'], mode) / 1e6
        waited = seconds(cpu['child' + mode + 'Ticks'], mode) / cpu['ticksPerSecond']
        require(math.isclose(direct + waited, cpu[mode.lower() + 'Seconds']), 'CPU subtotals')
    require(math.isclose(cpu['userSeconds'] + cpu['systemSeconds'], cpu['seconds']), 'CPU total')
    return seconds(cpu['seconds'], 'cpu')


def suite(workdir, variant, stage):
    plan = load(workdir / 'plan.json')
    cfg, impact = plan['options'], plan['impact']
    require(impact['full'] and not any(cfg[k] for k in ('only', 'modules', 'owners', 'ids', 'changed')),
            f'partial plan {workdir}')
    require(cfg['legacySuite'] == (variant != 'exported') and cfg['stages'] == [stage],
            f'wrong stage or version {workdir}')
    require(sorted(impact['ids']) == sorted(manifest()), f'incomplete scope {workdir}')
    summary = load(workdir / 'summary.json')
    with (workdir / 'results.ndjson').open(encoding='utf-8') as f:
        runs = [json.loads(line) for line in f]
    jobs = plan['jobs']
    require(len(runs) == len(jobs) == summary['jobs'] > 0, f'job count in {workdir}')
    seen, ids, counts, issues, proofs = set(), set(), Counter(), [], []
    for test, row in zip(jobs, runs, strict=True):
        key = test['key']
        require(key not in seen and all(row[k] == test[k] for k in ('key', 'ids', 'stage')),
                f'duplicate, reordered or wrong result: {key}')
        seen.add(key)
        ids.update(test['ids'])
        require(row['stage'] == stage and row['status'] in OUTCOMES, f'wrong outcome in {key}')
        counts[row['status']] += 1
        if row['status'] != 'passed':
            issues.append(key)
        else:
            require(not row.get('missing') and not row.get('error') and not row.get('signal')
                    and row.get('code', 0) == 0, f'nonzero return in {key}')
        clock(row['cpu'])
        seconds(row['seconds'], key)
        proof = {k: row[k] for k in ('key', 'ids', 'stage', 'status', 'seconds', 'cpu')}
        proof.update(variant=variant, script=test['script'])
        proof['planHash'] = hashlib.sha256(json.dumps(test, sort_keys=True).encode()).hexdigest()
        for field in ('before', 'after', 'code', 'signal'):
            if field in row:
                proof[field] = row[field]
        if test['script'] == 'byte-comparison':
            require(row['status'] == ('passed' if row['before'] == row['after'] else 'failed'),
                    f'byte comparison disagrees with digests in {key}')
        elif row.get('command'):
            for stream in ('stdout', 'stderr'):
                proof[stream] = sha(workdir / key / (stream + '.log'))
        proofs.append(proof)
    require(issues == summary['issues'], f'omitted issue in {workdir}')
    require(all(counts[k] == summary[k] == summary['stages'][stage][k] for k in OUTCOMES),
            f'wrong totals in {workdir}')
    require(math.isclose(sum(r['seconds'] for r in runs), summary['stages'][stage]['seconds']),
            f'wrong duration in {workdir}')
    result = (variant, stage, len(ids), len(jobs), *(counts[k] for k in OUTCOMES),
              seconds(summary['seconds'], stage), clock(summary['cpu']))
    return result, proofs


def collect(work, directories, controls):
    results, details = [], []
    expected = [(v, s) for v in VARIANTS for s in STAGES] + [('exported', 'bytes')]
    expected += [('before-control', stage) for stage in controls]
    require(set(controls) <= set(STAGES) and len(set(controls)) == len(controls), 'bad control stages')
    require(set(directories) <= {'-'.join(pair) for pair in expected}, 'unknown stage override')
    for variant, stage in expected:
        key = f'{variant}-{stage}'
        summary, rows = suite(work / directories.get(key, key), variant, stage)
        results.append(summary)
        details.extend(rows)
    byte_rows = [p for p in details if p['script'] == 'byte-comparison']
    require(sorted(p['ids'] for p in byte_rows) == [[match] for match in sorted(manifest())],
            'each original export must be compared exactly once')
    return results, details
