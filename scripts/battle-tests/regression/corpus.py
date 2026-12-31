"""Verify the full set of replay inputs and per-match observation receipts."""
import csv
import hashlib
import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
FIXTURES = ROOT / 'scripts/fixtures/battle'
GROUPS = {'samples': 133, 'units': 14, 'extra': 18}
TABLES = frozenset('''aim blind comparison confirmation counts edges evidence fields forms groups
identity innate-status inventory map matches radius summons timing treads unassigned unmatched vision'''.split())


def require(test, reason):
    if not test:
        raise ValueError(reason)


def sha(file):
    with file.open('rb') as handle:
        return hashlib.file_digest(handle, 'sha256').hexdigest()


def load(file):
    return json.loads(file.read_text(encoding='utf-8'))


def manifest():
    entries = {}
    for name, count in GROUPS.items():
        with (FIXTURES / (name + '.csv')).open(encoding='utf-8') as handle:
            rows = list(csv.DictReader(handle))
        require(len(rows) == count, f'{name} has {len(rows)} entries, expected {count}')
        for row in rows:
            match = row['id']
            require(match not in entries, f'duplicate {match}')
            entries[match] = (name, row['sha256'])
    return entries


def parts_lock(folder, prior):
    lock = load(folder / 'sources.lock')
    require(lock['prior'] is prior, f'wrong source variant in {folder}')
    digest = hashlib.sha256(lock['node'].encode())
    for path, value in sorted(lock['files'].items()):
        digest.update(f'{path}\0{value}'.encode())
    require(digest.hexdigest() == lock['source'], f'damaged lock in {folder}')
    return lock['source']


def receipt(folder, source, group, match, digest):
    record = load(folder / f'{match}.json')
    key = dict(schema=1, id=match, group=group, full=(group == 'samples'), source=source,
               boundary=True, export=digest)
    require(record['key'] == key, f'input or boundary mismatch in {folder}/{match}')
    require(record['checksum'] == sha(folder / f'{match}.v8.gz'), f'damaged checkpoint {match}')
    stats = record['stats']
    require(not stats['differences'], f'assertion differences in {folder}/{match}')
    for key in ('seconds', 'cpu', 'peakKiB', 'times'):
        value = stats[key]
        require(math.isfinite(value) and value > 0, f'{key} missing in {folder}/{match}')
    require(type(stats['times']) is int, f'invalid observation count in {match}')
    return stats


def read_table(folder, name, expected):
    with (folder / f'{name}.tsv').open(encoding='utf-8') as src:
        rows = list(csv.DictReader(src, delimiter='\t', quoting=csv.QUOTE_NONE))
    require(len(rows) == len(expected) and [row['比赛'] for row in rows] == expected,
            f'incomplete or unsorted {folder}/{name}')
    return {r['比赛']: r for r in rows}


def table_pairs(group, old, new):
    for folder in (old, new):
        names = {f.stem for f in folder.glob('*.tsv')}
        require(names == TABLES, f'table set differs in {folder}: {names ^ TABLES}')
    for stem in sorted(TABLES):
        left, right = (folder / f'{stem}.tsv' for folder in (old, new))
        a, b = sha(left), sha(right)
        yield (group, stem, left.stat().st_size, right.stat().st_size, a, b, a == b)


def archive_digest(folder, match, expected):
    files = list(folder.glob(f'{match}_*.dem.bz2'))
    require(len(files) == 1, f'expected one recording for {match}')
    digest = sha(files[0])
    require(digest == expected, f'recording changed for {match}')
    return digest


def evidence(work, dems, old_parts, new_parts, control):
    """Retain original byte results even where a separate control input is supplied."""
    entries, records, tables = manifest(), [], []
    sources = [set(), set()]
    require(set(control) <= GROUPS.keys(), 'unknown control group')
    for group in GROUPS:
        matches = sorted(k for k, value in entries.items() if value[0] == group)
        variant = 'before-control' if group in control else 'before'
        report = [work / f'measure-{variant}-{group}', work / f'measure-exported-{group}']
        tables.extend(table_pairs(group, *report))
        paths = [work / 'measure-before-control-parts' if group in control else old_parts, new_parts]
        parts = [root / group for root in paths]
        locks = [parts_lock(folder, i == 0) for i, folder in enumerate(parts)]
        for i, lock in enumerate(locks):
            sources[i].add(lock)
        vision = [read_table(r, 'vision', matches) for r in report]
        exports = [read_table(r, 'matches', matches) for r in report]
        differences = 0
        for match in matches:
            original, checked, current = [work / d / f'{match}.json'
                                          for d in ('before', variant, 'exported')]
            baseline, branch = sha(original), sha(current)
            equal = baseline == branch
            differences += not equal
            require(sha(checked) == branch, f'comparison inputs differ in {group}/{match}')
            stats = []
            for i in range(2):
                stats.append(receipt(parts[i], locks[i], group, match, branch))
                require(stats[i]['times'] == int(vision[i][match]['采样时刻']),
                        f'vision count mismatch in {match}')
                require(current.stat().st_size == int(exports[i][match]['字节']),
                        f'export size mismatch in {match}')
            first, second = stats
            archive = archive_digest(dems, match, entries[match][1])
            records.append((group, match, archive, original.stat().st_size,
                            current.stat().st_size, baseline, branch, equal, variant, *locks,
                            first['times'], second['times'], first['cpu'], second['cpu']))
        require((group in control) == (differences > 0), f'unexpected control for {group}')
    require(all(len(keys) == 1 for keys in sources), 'source changed across groups')
    return records, tables
