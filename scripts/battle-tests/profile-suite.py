"""Time original and current suites with the same stage and selection arguments."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import resource
import statistics
import subprocess
import time

ROOT = Path(__file__).resolve().parents[2]


def cpu_seconds():
    usage = resource.getrusage(resource.RUSAGE_CHILDREN)
    return usage.ru_utime + usage.ru_stime


def scope(plan):
    jobs = plan['jobs']
    return {
        'involved': plan['impact']['ids'] if any(job['ids'] for job in jobs) else [],
        'samples': sorted({match for job in jobs for match in job['ids']}),
        'jobs': len(jobs),
        'planSha256': hashlib.sha256(json.dumps(jobs, sort_keys=True).encode('utf8')).hexdigest(),
    }


def command(options, variant):
    result = ['node', 'scripts/run-battle-tests.cjs']
    if variant == 'before':
        result.extend(['--root', options.baseline_root, '--legacy-suite'])
    for stage in options.stage:
        result.extend(['--stage', stage])
    if 'real' in options.stage:
        result.extend(['--replays', options.before if variant == 'before' else options.replays])
        if options.legacy:
            result.extend(['--legacy', options.legacy])
    return result


def prepare(options, variant, owner):
    cmd = command(options, variant)
    select = ['--owner', owner] if owner else ['--full']
    plan = json.loads(subprocess.check_output([*cmd, *select, '--plan'], cwd=ROOT))
    if owner:
        if plan['impact']['full'] or plan['impact']['owners'] != [owner]:
            raise ValueError(f'Uncertain scope for {owner}: {plan["impact"]}')
        directory, = (ROOT / 'battle').glob('*/' + owner)
        changed = directory / 'index.js'
        if not changed.is_file():
            changed = next(p for p in sorted(directory.iterdir())
                           if p.is_file() and p.suffix in {'.js', '.java', '.cjs'})
        alt = json.loads(subprocess.check_output([*cmd, '--changed', changed, '--plan'], cwd=ROOT))
        if alt['jobs'] != plan['jobs'] or alt['impact'] != plan['impact']:
            raise ValueError(f'Different selection for {changed}')
    return [*cmd, *select], scope(plan)


def trial(options, number, variant, owner, prepared):
    cmd, planned = prepared
    name = f'{number:02d}-{variant}-{owner or "all"}'
    folder = options.out / name
    with (options.out / (name + '.log')).open('xb') as log:
        wall, cpu = time.perf_counter(), cpu_seconds()
        run = subprocess.run([*cmd, '--out', folder], stdout=log, stderr=subprocess.STDOUT, cwd=ROOT)
        elapsed, used = time.perf_counter() - wall, cpu_seconds() - cpu
    actual = scope(json.loads((folder / 'plan.json').read_text(encoding='utf8')))
    if actual != planned:
        raise ValueError(f'Test scope changed during {name}')
    result = json.loads((folder / 'summary.json').read_text(encoding='utf8'))
    return dict(trial=number, variant=variant, owner=owner, wallSeconds=elapsed, cpuSeconds=used,
                code=run.returncode, passed=result['passed'], failed=result['failed'],
                missing=result['missing'], **actual)


def summarize(rows, rounds):
    if len(rows) != rounds or {r['trial'] for r in rows} != set(range(1, rounds + 1)):
        raise ValueError('Missing or duplicated timing rounds')
    if len({r['planSha256'] for r in rows}) != 1:
        raise ValueError('Different scope across timing rounds')
    if rounds < 3 or any(r['code'] or r['failed'] or r['missing'] or r['passed'] != r['jobs'] for r in rows):
        return {'status': 'incomplete'}
    return dict(status='passed', jobs=rows[0]['jobs'], samples=len(rows[0]['samples']),
                medianWallSeconds=statistics.median(r['wallSeconds'] for r in rows),
                medianCpuSeconds=statistics.median(r['cpuSeconds'] for r in rows))


def revision(path):
    try:
        return subprocess.check_output(['git', '-C', path, 'rev-parse', '--verify', 'HEAD'],
                                       stderr=subprocess.DEVNULL, text=True).strip()
    except (FileNotFoundError, subprocess.CalledProcessError):
        return None


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--baseline-root', required=True, type=Path)
    cli.add_argument('--before', type=Path)
    cli.add_argument('--replays', type=Path)
    cli.add_argument('--legacy', type=Path)
    cli.add_argument('--out', required=True, type=Path)
    cli.add_argument('--stage', action='append', choices=['offline', 'real'], required=True)
    choose = cli.add_mutually_exclusive_group(required=True)
    choose.add_argument('--owner')
    choose.add_argument('--full', action='store_true')
    cli.add_argument('--rounds', default=3, type=int)
    options = cli.parse_args()
    if options.rounds < 3 or 'real' in options.stage and not (options.before and options.replays):
        cli.error('Request at least three rounds and pass both replay directories for real tests')
    for key in ['baseline_root', 'before', 'replays', 'legacy', 'out']:
        if value := getattr(options, key):
            setattr(options, key, value.resolve())
    owner = options.owner
    variants = ['before', 'current']
    commands = {name:prepare(options, name, owner) for name in variants}
    before, current = [commands[name][1] for name in variants]
    if before['involved'] != current['involved'] or not set(before['samples']) <= set(current['samples']):
        raise ValueError('Inspect changed sample dependencies before timing')
    options.out.mkdir(parents=True, exist_ok=False)
    info = dict(node=subprocess.check_output(['node', '--version'], text=True).strip(),
                nodeOptions=os.getenv('NODE_OPTIONS', ''), stage=options.stage, commands=commands,
                cpuAffinity=sorted(os.sched_getaffinity(0)) if hasattr(os, 'sched_getaffinity') else None,
                before=revision(options.baseline_root), current=revision(ROOT))
    (options.out / 'scope.json').write_text(json.dumps(info, default=str, indent=2) + '\n', encoding='utf8')
    trials = {variant:[] for variant in variants}
    with (options.out / 'rounds.jsonl').open('x', encoding='utf8') as stream:
        for number in range(1, options.rounds + 1):
            for variant in variants if number % 2 else variants[::-1]:
                row = trial(options, number, variant, owner, commands[variant])
                trials[variant].append(row)
                print(json.dumps(row), file=stream, flush=True)
                print(number, variant, row['passed'], '/', row['jobs'], row['wallSeconds'], flush=True)
    summary = {key:summarize(rows, options.rounds) for key, rows in trials.items()}
    (options.out / 'medians.json').write_text(json.dumps(summary, indent=2) + '\n', encoding='utf8')
    print(summary)
    return int(any(row['status'] != 'passed' for row in summary.values()))


if __name__ == '__main__':
    raise SystemExit(main())
