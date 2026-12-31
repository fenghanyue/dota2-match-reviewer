"""Compare both 18-table writers on the same verified evidence, then compare datasets."""
import argparse
import csv
from hashlib import sha256
import json
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[3]
REPORT = Path('scripts/measure-map-units.py')
ORIGINAL = '4313eaed11199d2428329dbe8eaef6e9135759458bba83d2906803456819d156'
TABLES = '''aim blocks bounces changes connections delayed echoes effects forms gaps
items matches mixed objects projectiles strikes units wisps'''.split()


def digest(file):
    return sha256(file.read_bytes()).hexdigest()


def evidence(work, legacy):
    sources = work / 'sources.json'
    audit = json.loads(sources.read_bytes())
    present = {str(f.relative_to(work)) for f in work.rglob('*') if f.is_file() and f != sources}
    if present != set(audit['files']):
        raise ValueError(f'Unexpected or omitted evidence in {work}')
    for name, info in audit['files'].items():
        if digest(work / name) != info['sha256']:
            raise ValueError('Evidence changed: ' + name)
    origins = []
    for job in audit['inputs']:
        if job['legacy'] is not legacy:
            raise ValueError(f'Unexpected suite for {work}')
        run = Path(job['run'])
        if digest(run / 'plan.json') != job['plan'] or digest(run / 'results.ndjson') != job['results']:
            raise ValueError(f'Source run changed in {run}')
        origins.append({'plan': job['plan'], 'results': job['results']})
    if not origins:
        raise ValueError(f'No source runs in {work}')
    return {
        'sourcesSha256': digest(sources), 'files': len(present), 'counts': audit['counts'],
        'runs': origins, 'retries': [{k: row[k] for k in ('key', 'status', 'repeatedStatus')}
                                    for row in audit['retries']]
    }


def write_report(script, work, destination):
    with destination.with_suffix('.log').open('xb') as log:
        subprocess.run([sys.executable, script, work, destination], check=True,
                       stdout=log, stderr=subprocess.STDOUT)
    if {p.name for p in destination.iterdir()} != {name + '.tsv' for name in TABLES}:
        raise ValueError(f'Incomplete or unexpected table names in {destination}')


def match(left, right):
    if left.read_bytes() != right.read_bytes():
        raise ValueError(f'Byte mismatch: {left} and {right}')


def describe(folder, name):
    a, b = (folder / version / (name + '.tsv') for version in ('baseline', 'current'))
    match(a, b)
    with a.open(newline='', encoding='utf8') as stream:
        reader = csv.reader(stream, delimiter='\t')
        header = next(reader)
        rows = list(reader)
    if not header or any(len(row) != len(header) for row in rows):
        raise ValueError(f'Invalid columns for {name}')
    return [len(rows), len(header), a.stat().st_size, digest(a), digest(b)]


def compare(base, work, destination, legacy):
    destination.mkdir()
    proof = evidence(work, legacy)
    write_report(base / REPORT, work, destination / 'baseline')
    write_report(ROOT / REPORT, work, destination / 'current')
    if proof != evidence(work, legacy):
        raise ValueError(f'Inputs changed while writing {destination}')
    (destination / 'proof.json').write_text(json.dumps(proof, indent=2) + '\n', encoding='utf8')
    return {name: describe(destination, name) for name in TABLES}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--baseline', type=Path, required=True)
    parser.add_argument('--before', type=Path, required=True)
    parser.add_argument('--current', type=Path)
    parser.add_argument('--out', type=Path, required=True)
    args = parser.parse_args()
    if digest(args.baseline / REPORT) != ORIGINAL:
        parser.error('Expected the 13d3fb0 measure-map-units.py writer')
    args.out.mkdir(parents=True)
    comparisons = {'重构前': compare(args.baseline, args.before, args.out / 'before', True)}
    if args.current:
        comparisons['本分支'] = compare(args.baseline, args.current, args.out / 'current', False)
        for name in TABLES:
            match(args.out / 'before/current' / (name + '.tsv'),
                  args.out / 'current/current' / (name + '.tsv'))
    with (args.out / 'tables.tsv').open('x', newline='', encoding='utf8') as output:
        writer = csv.writer(output, delimiter='\t', lineterminator='\n')
        writer.writerow(['输入', '表名', '数据行', '列', '字节', '13d3fb0 汇总器 SHA-256', '本分支汇总器 SHA-256'])
        for label, tables in comparisons.items():
            for name in TABLES:
                writer.writerow([label, name, *tables[name]])
    print('PASS', len(comparisons), 'evidence sets,', len(TABLES), 'tables each, byte-identical')


if __name__ == '__main__':
    main()
