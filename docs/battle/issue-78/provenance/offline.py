"""Collect and replay the twelve offline owner timings from profile-suite.py."""

import argparse
import gzip
import hashlib
import json
import math
import statistics
from pathlib import Path

OWNERS = ('sniper', 'ringmaster')
SIDES = ('before', 'current')
ORDER = [(n, side) for n in (1, 2, 3) for side in (SIDES if n % 2 else SIDES[::-1])]
RUNNER = ['node', 'scripts/run-battle-tests.cjs']


def require(condition, context):
    if not condition:
        raise ValueError(context)


def read(path):
    return json.loads(path.read_bytes())


def lines(path):
    return [json.loads(line) for line in path.read_bytes().splitlines()]


def capture(directory, owner):
    config = read(directory / 'scope.json')
    baseline = config['commands']['before'][0]
    require(baseline[:3] == [*RUNNER, '--root'], owner)
    baseline[3], legacy = '$BASELINE', baseline[3]
    samples = []
    for n, side in ORDER:
        d = directory / f'{n:02d}-{side}-{owner}'
        plan = read(d / 'plan.json')
        options = plan['options']
        require(not plan['impact']['full'] and plan['impact']['owners'] == [owner], d)
        require(options['stages'] == ['offline'] and options['owners'] == [owner], d)
        require(options['legacySuite'] == (side == 'before'), d)
        root = options['root']
        require((root == legacy) == (side == 'before'), d)
        results = lines(d / 'results.ndjson')
        prefix = '$BASELINE' if side == 'before' else '$REPO'
        for row in results:
            exe, *args = row['command']
            row['command'] = [Path(exe).name, *[v.replace(root + '/', prefix + '/') for v in args]]
        samples.append({'trial': n, 'variant': side, 'jobs': plan['jobs'], 'results': results,
                        'summary': read(d / 'summary.json')})
    return {'config': config, 'samples': samples, 'rounds': lines(directory / 'rounds.jsonl'),
            'medians': read(directory / 'medians.json')}


def positive(value):
    return type(value) in (int, float) and math.isfinite(value) and value > 0


def check_cpu(cpu, context):
    ticks = cpu['ticksPerSecond']
    require(cpu['complete'] is True and positive(ticks), context)
    for kind in ('user', 'system'):
        runner = cpu[f'runner{kind.title()}Us']
        child = cpu[f'child{kind.title()}Ticks']
        require(type(runner) is int and type(child) is int and min(runner, child) >= 0, context)
        require(cpu[kind + 'Seconds'] == runner / 1e6 + child / ticks, context)
    require(cpu['seconds'] == cpu['userSeconds'] + cpu['systemSeconds'] > 0, context)


def check_run(owner, row, sample, config):
    jobs, results, total = sample['jobs'], sample['results'], sample['summary']
    side = row['variant']
    context = (owner, side, row['trial'])
    command, scope = config['commands'][side]
    base = ['--root', '$BASELINE', '--legacy-suite'] if side == 'before' else []
    require(command == [*RUNNER, *base, '--stage', 'offline', '--owner', owner], command)
    digest = hashlib.sha256(json.dumps(jobs, sort_keys=True).encode('utf8')).hexdigest()
    require(scope == {'jobs': len(jobs), 'planSha256': digest, 'samples': [], 'involved': []}, context)
    require(all(row[key] == value for key, value in scope.items()), context)
    require(row['owner'] == owner and row['code'] == 0, context)
    require(positive(row['cpuSeconds']) and positive(row['wallSeconds']), context)
    require(total['jobs'] == len(results) == len({j['key'] for j in jobs}) == len(jobs) > 0, context)
    for obj in (row, total, total['stages']['offline']):
        require(obj['passed'] == len(jobs) and obj['missing'] == obj['failed'] == 0, context)
    require(not total['issues'] and list(total['stages']) == ['offline'], context)
    check_cpu(total['cpu'], context)
    elapsed = 0.0
    for job, result in zip(jobs, results):
        key = job['key']
        prefix = '$BASELINE/' if side == 'before' else '$REPO/'
        launch = [job['command']] if 'command' in job else ['node', '--expose-gc']
        expected = [*launch, prefix + job['script'], *job.get('args', [])]
        require(result['key'] == key and result['command'] == expected, key)
        require(result['stage'] == job['stage'] == 'offline' and job['ids'] == result['ids'] == [], key)
        require(result['status'] == 'passed' and result['code'] == 0 and not result['missing'], key)
        require(result['signal'] is None and positive(result['seconds']), key)
        check_cpu(result['cpu'], key)
        elapsed += result['seconds']
    require(total['stages']['offline']['seconds'] == elapsed <= total['seconds'] <= row['wallSeconds'], context)


def check(archive):
    require(set(archive) == set(OWNERS), 'owner coverage')
    common = None
    report = {}
    for owner in OWNERS:
        data = archive[owner]
        config, rows = data['config'], data['rounds']
        settings = [config[k] for k in ('stage', 'cpuAffinity', 'node', 'nodeOptions', 'before')]
        require(settings[0] == ['offline'] and len(settings[1]) == 1, owner)
        require(common is None or settings == common, 'environment')
        require(config['before'].startswith('13d3fb0'), 'baseline')
        common = settings
        for series in (rows, data['samples']):
            require([(r['trial'], r['variant']) for r in series] == ORDER, owner)
        for row, sample in zip(rows, data['samples']):
            check_run(owner, row, sample, config)
        medians = {}
        for side in SIDES:
            runs = [r for r in rows if r['variant'] == side]
            medians[side] = {
                'status': 'passed', 'jobs': runs[0]['jobs'], 'samples': 0,
                'medianWallSeconds': statistics.median(r['wallSeconds'] for r in runs),
                'medianCpuSeconds': statistics.median(r['cpuSeconds'] for r in runs),
            }
        require(data['medians'] == medians, owner)
        report[owner] = {'config': config, 'rounds': rows, 'medians': medians}
    return report


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--capture', type=Path, nargs=2, metavar=('SNIPER', 'RINGMASTER'))
    cli.add_argument('--archive', type=Path, required=True)
    cli.add_argument('--report', type=Path, required=True)
    args = cli.parse_args()
    if args.capture:
        data = {name: capture(path, name) for name, path in zip(OWNERS, args.capture)}
        report = check(data)
        raw = json.dumps(data, sort_keys=True, separators=(',', ':')).encode('utf8')
        with args.archive.open('xb') as out:
            out.write(gzip.compress(raw, mtime=0))
        with args.report.open('x', encoding='utf8') as out:
            out.write(json.dumps(report, sort_keys=True, indent=2) + '\n')
    checked = check(json.loads(gzip.decompress(args.archive.read_bytes())))
    require(checked == read(args.report), args.report)
    print('PASS', json.dumps({owner: entry['medians'] for owner, entry in checked.items()}))


if __name__ == '__main__':
    main()
