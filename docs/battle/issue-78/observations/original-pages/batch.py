"""Measure each original-page invocation, retaining failures and verified prior work."""

import argparse
import ctypes
import datetime
import os
import hashlib
import json
from pathlib import Path
import resource
import subprocess
import time

HERE = Path(__file__).resolve().parent


def sha(data):
    return hashlib.sha256(data).hexdigest()


def save(file, data):
    with file.open('x', encoding='utf8') as f:
        json.dump(data, f, sort_keys=True, indent=2)
        f.write('\n')


def guard(ceiling):
    if ceiling is None:
        return
    stat = Path('/sys/fs/cgroup/memory.stat').read_text().splitlines()
    resident = sum(int(row.split()[1]) for row in stat if row.split()[0] in ('anon', 'shmem'))
    if resident >= ceiling * 2**30:
        print('Pause before job at', round(resident / 2**30, 3), 'GiB', flush=True)
        raise SystemExit(3)


def adopt_browser_processes():
    # A renderer can outlive its Chromium parent. Reap our own orphaned
    # descendants so getrusage accounts for that work, too (Linux prctl).
    libc = ctypes.CDLL(None, use_errno=True)
    if libc.prctl(36, 1, 0, 0, 0):  # PR_SET_CHILD_SUBREAPER
        err = ctypes.get_errno()
        raise OSError(err, os.strerror(err))


def finish_browser_processes():
    count = 0
    while True:
        try:
            os.waitpid(-1, 0)
        except ChildProcessError:
            return count
        count += 1


def replay(command, path, folder):
    location = folder / ('attempt-' + str(time.time_ns()))
    location.mkdir()
    started = datetime.datetime.now(datetime.timezone.utc).isoformat()
    usage = resource.getrusage(resource.RUSAGE_CHILDREN)
    clock = time.perf_counter_ns()
    run = subprocess.run([*command, '--file', path], capture_output=True)
    adopted = finish_browser_processes()
    elapsed = time.perf_counter_ns() - clock
    after = resource.getrusage(resource.RUSAGE_CHILDREN)
    row = {'started': started, 'elapsedNs': elapsed, 'code': run.returncode, 'adopted': adopted,
           'userSeconds': after.ru_utime - usage.ru_utime, 'systemSeconds': after.ru_stime - usage.ru_stime,
           'stdout': sha(run.stdout), 'stderr': sha(run.stderr)}
    for name in ('stdout', 'stderr'):
        (location / (name + '.log')).write_bytes(getattr(run, name))
    save(location / 'time.json', row)
    return location


def run(args):
    adopt_browser_processes()
    options = ['node', '--expose-gc', str(HERE / 'run.cjs'), '--baseline', str(args.baseline.resolve())]
    check = lambda: json.loads(subprocess.check_output([*options, '--stamp']))
    guard(args.memory_limit_gib)
    spec = check()
    dest = args.out.resolve()
    dest.mkdir(exist_ok=True, parents=True)
    context = dest / 'spec.json'
    if context.exists():
        if json.loads(context.read_bytes()) != spec:
            raise ValueError('The page source, runner, expectations or runtime changed')
    else:
        save(context, spec)
    pending = 0
    for sample in spec['expected']:
        key = sample['id']
        file = args.replays.resolve() / (key + '.json')
        if sha(file.read_bytes()) != sample['sha256']:
            raise ValueError(f'Unexpected replay bytes for {key}')
        folder = dest / key
        folder.mkdir(exist_ok=True)
        receipt = folder / 'passed'
        if receipt.exists():
            child = folder / receipt.read_text().strip()
        else:
            if args.limit and pending >= args.limit:
                print('Reached requested batch size', args.limit)
                return
            guard(args.memory_limit_gib)
            print('Starting', key, sample['groups'], sample['draws'], flush=True)
            child = replay(options, file, folder)
            pending += 1
        info = json.loads((child / 'time.json').read_bytes())
        if not (info['code'] == 0 and info['stderr'] == sha((child / 'stderr.log').read_bytes()) == sha(b'')
                and info['stdout'] == sha((child / 'stdout.log').read_bytes()) == sample['assertions']):
            raise ValueError(f'Page evidence did not match. Preserved {child}')
        if not receipt.exists():
            with receipt.open('x') as out:
                out.write(child.name + '\n')
            print('PASS', key, 'wall', round(info['elapsedNs'] / 1e9, 3), 'CPU',
                  round(info['userSeconds'] + info['systemSeconds'], 3), flush=True)
    if check() != spec:
        raise ValueError('The source or runtime changed during the run')
    print('Verified', len(spec['expected']), 'pages')


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    for flag in ('baseline', 'replays', 'out'):
        cli.add_argument('--' + flag, type=Path, required=True)
    cli.add_argument('--limit', type=int)
    cli.add_argument('--memory-limit-gib', type=float, help='Optional cgroup v2 limit for starting the next job')
    opts = cli.parse_args()
    if opts.limit is not None and opts.limit < 1:
        cli.error('expected a positive batch size')
    run(opts)
