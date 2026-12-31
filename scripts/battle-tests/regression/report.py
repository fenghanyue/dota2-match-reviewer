#!/usr/bin/env python3
"""Write complete, reviewable #78 receipts; raw failures always produce non-zero status."""
import argparse
import csv
import gzip
import io
import json
import sys
from pathlib import Path

sys.dont_write_bytecode = True
from corpus import evidence, require
from jobs import collect

GAMES = '''group match rawSha256 beforeBytes exportedBytes beforeHash exportedHash equal
           comparisonInput oldInputs newInputs beforeTimes exportedTimes beforeCpu exportedCpu'''
TABLES = 'group table beforeBytes exportedBytes beforeHash exportedHash equal'
SUITES = 'variant stage matches jobs passed failed missing seconds cpuSeconds'


def tsv(headers, rows):
    result = io.StringIO()
    out = csv.writer(result, delimiter='\t', lineterminator='\n')
    out.writerow(headers.split())
    for row in rows:
        require(len(row) == len(headers.split()), 'column count')
        out.writerow(row)
    return result.getvalue().encode()


def run(args):
    results = args.output
    if not args.check:
        results.mkdir(parents=True, exist_ok=True)
    problems = []
    games, tables = evidence(args.work, args.dems,
                             args.old_parts or args.work / 'measure-before-parts',
                             args.new_parts or args.work / 'measure-exported-parts', args.control)
    summaries, proofs = collect(args.work, dict(a.split('=', 1) for a in args.directory),
                               args.repeat)
    observed = {row[1]: row[5:7] for row in games}
    for p in proofs:
        if p['script'] == 'byte-comparison':
            require(observed[p['ids'][0]] == (p['before'], p['after']), 'input changed after byte check')
        if p['status'] != 'passed':
            problems.append((p['variant'], p['key'], p['status']))
    for group, name, *_, equal in tables:
        if not equal:
            problems.append((group, name, 'table mismatch'))
    for row in games:
        if row[11] != row[12]:
            problems.append((row[0], row[1], 'vision count mismatch'))
    outputs = {
        'games.tsv': tsv(GAMES, games), 'tables.tsv': tsv(TABLES, tables),
        'suites.tsv': tsv(SUITES, summaries),
        'jobs.jsonl.gz': gzip.compress(b''.join((json.dumps(p, separators=(',', ':')) + '\n').encode()
                                              for p in proofs), mtime=0)
    }
    for name, data in outputs.items():
        path = results / ('regression-' + name)
        if args.check:
            prev = path.read_bytes()
            if name.endswith('.gz'):
                prev, data = gzip.decompress(prev), gzip.decompress(data)
            require(prev == data, f'changed report {name}')
        else:
            path.write_bytes(data)
    print(f'{len(games)} matches, {len(tables)} tables, {len(proofs)} jobs, {len(problems)} differences')
    for problem in problems:
        print(*problem)
    return int(bool(problems))


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('dems', type=Path)
    cli.add_argument('work', type=Path)
    cli.add_argument('output', type=Path)
    cli.add_argument('--old-parts', type=Path)
    cli.add_argument('--new-parts', type=Path)
    cli.add_argument('--directory', action='append', default=[], metavar='VARIANT-STAGE=DIR')
    cli.add_argument('--control', action='append', default=[], metavar='GROUP')
    cli.add_argument('--repeat', action='append', default=[], metavar='STAGE')
    cli.add_argument('--check', action='store_true')
    sys.exit(run(cli.parse_args()))
