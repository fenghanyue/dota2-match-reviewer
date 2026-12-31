"""Rebuild the two fixed report cohorts from verified receipts and merged tables."""
from collections import defaultdict
from hashlib import sha256
import json
from pathlib import Path
from tempfile import TemporaryDirectory

from .results import descriptors, load
from .tables import FIXTURES, read, index

COHORTS = {'samples': 'main', 'units': 'units'}


def store(work, audit, relative, data, source, key=None):
    dest = work / relative
    dest.parent.mkdir(parents=True, exist_ok=True)
    with dest.open('xb') as f:
        f.write(data)
    audit['files'][str(relative)] = {'source': str(source), 'key': key, 'sha256': sha256(data).hexdigest()}


def verify_match_set(path, ids):
    if set(index(read(path))) != ids:
        raise ValueError(f'Incomplete or unexpected match list in {path}')


def assemble(work, audit, reports, cohorts, jobs, registry):
    reference = cohorts['samples'] | cohorts['units']
    if cohorts['samples'] & cohorts['units']:
        raise ValueError('Repeated match across cohorts')
    for name, folder in COHORTS.items():
        for table in ['matches', 'vision', 'map', 'aim', 'fields', 'forms', 'inventory']:
            path = reports[name].resolve() / (table + '.tsv')
            if table == 'inventory' and name == 'units' and not path.exists():
                continue  # The original aggregate only reads inventory from the main cohort.
            relative = Path(folder) / path.name
            store(work, audit, relative, path.read_bytes(), path)
            if table in ('matches', 'vision'):
                verify_match_set(work / relative, cohorts[name])
    seen = defaultdict(set)
    for job in jobs:
        if job.variant:
            if job.output != 'teleports' or set(job.ids) != cohorts[job.variant]:
                raise ValueError(f'Incomplete group for {job.key}')
            relative = Path(COHORTS[job.variant]) / 'teleports.tsv'
        else:
            mid, = job.ids
            if mid not in reference:
                raise ValueError(f'Unexpected match {mid}')
            relative = Path(job.output) / (mid + '.pass')
        seen[job.output, job.variant].update(job.ids)
        store(work, audit, relative, job.data(), job.run, job.key)
        if job.variant:
            verify_match_set(work / relative, cohorts[job.variant])
    for key, rule in registry.items():
        expected = reference if rule['samples'] == 'reference' else cohorts[rule['samples']]
        condition = rule.get('when', {})
        required = set().union(*(cohorts[group] for group in condition.get('groups', ()))) if condition else expected
        if not required <= seen[key] <= expected:
            raise ValueError(f'Incomplete or extra results for {key}')
    audit['counts'] = {str(name) + ('/' + variant if variant else ''): len(ids)
                       for (name, variant), ids in seen.items()}


def collect(reports, runs, retries, output):
    if output.exists():
        raise FileExistsError(output)
    output.parent.mkdir(parents=True, exist_ok=True)
    audit = {'inputs': [], 'files': {}, 'retries': []}
    registry = descriptors()
    cohorts = {name: set(index(read(FIXTURES / (name + '.csv')), 'id')) for name in COHORTS}
    selected = load(runs, retries, registry, audit)
    with TemporaryDirectory(dir=output.parent) as temp:
        work = Path(temp) / 'work'
        assemble(work, audit, reports, cohorts, selected, registry)
        (work / 'sources.json').write_text(json.dumps(audit, indent=2, sort_keys=True) + '\n', encoding='utf8')
        work.rename(output)
    return audit
