"""Benchmark the old and current Java exporters on the same unpacked DEM (Linux).

Prepare CLARITY_DEPS_DIR with parser/export-replay.sh. The input is a raw
.dem, independent of compression and download speed. Only the exporter JVM,
including startup and output writes, contributes to the per-run statistics.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import statistics
import runpy
import subprocess
import tempfile
import time

ROOT = Path(__file__).resolve().parents[1]


def compile_exporter(source, classes, deps):
    if (source / 'sources.py').exists():
        files = [runpy.run_path(str(source / 'sources.py'))['write_args'](classes)]
    else:
        files = [source / 'ReplayExport.java', source / 'FrameDelta.java',
                 *sorted(source.glob('Battle*.java'))]
        files = [p for p in files if p.exists()]
    subprocess.run(['javac', '-proc:none', '--release', '17', '-cp', deps, '-d', classes,
                    *files], check=True)


def measure(classes, deps, raw, output, compact, profile=None):
    cmd = ['java', '-XX:ActiveProcessorCount=2', '-Xmx1g',
           '-Dreplay.compact=' + str(compact).lower(), '-cp', f'{classes}:{deps}',
           'io.github.fenghanyue.dotareplay.ReplayExport', raw, output]
    if profile is not None:
        cmd.insert(1, '-Dreplay.profile=' + str(profile))
    start = time.monotonic()
    with subprocess.Popen(cmd, stdout=subprocess.DEVNULL) as proc:
        _, status, usage = os.wait4(proc.pid, 0)
        end = time.monotonic()
        proc.returncode = os.waitstatus_to_exitcode(status)
        if proc.returncode:
            raise subprocess.CalledProcessError(proc.returncode, cmd)
    with output.open('rb') as data:
        digest = hashlib.file_digest(data, 'sha256').hexdigest()
    return dict(bytes=output.stat().st_size, sha256=digest, elapsed=round(end - start, 3),
                cpu=round(usage.ru_utime + usage.ru_stime, 3), peakKiB=usage.ru_maxrss)


def compare(args, work):
    deps = os.path.join(os.environ['CLARITY_DEPS_DIR'], '*')
    results = {'baseline': [], 'new': []}
    for name, root in zip(results, [args.baseline, ROOT]):
        compile_exporter(root / 'parser', work / name, deps)
    for index in range(args.rounds):
        for name in (reversed(results) if index % 2 else results):
            trial = measure(work / name, deps, args.raw, work / f'{name}.json',
                            args.both_compact or name == 'new')
            results[name].append(trial)
    for name, trials in results.items():
        if len({t['sha256'] for t in trials}) != 1:
            raise ValueError(f'{name}: different exports of identical input')
    return [dict(build=name, bytes=runs[0]['bytes'], sha256=runs[0]['sha256'],
                 medianSeconds=statistics.median(r['elapsed'] for r in runs),
                 medianCpuSeconds=statistics.median(r['cpu'] for r in runs),
                 peakMiB=round(max(r['peakKiB'] for r in runs) / 1024, 1), runs=runs)
            for name, runs in results.items()]


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('baseline', type=Path, help='Root of a baseline checkout')
    parser.add_argument('raw', type=Path, help='Uncompressed DEM')
    parser.add_argument('--rounds', type=int, default=3)
    parser.add_argument('--both-compact', action='store_true',
                        help='Use compact mobile output in the baseline too (v0.7.0 and later)')
    options = parser.parse_args()
    if options.rounds < 1 or not options.raw.is_file():
        parser.error('Provide an unpacked DEM and at least one round')
    with tempfile.TemporaryDirectory() as tmp:
        print(json.dumps(compare(options, Path(tmp)), indent=2))
