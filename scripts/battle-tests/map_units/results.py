"""Read receipts from the battle test runner without re-running individual jobs."""
from dataclasses import dataclass
from hashlib import sha256
import json
from pathlib import Path
import re

from .tables import ROOT


def descriptors():
    files = [ROOT / 'scripts/battle-tests/integration.json', *sorted((ROOT / 'battle').glob('*/*/cases.json'))]
    result = {}
    for file in files:
        for entry in json.loads(file.read_text(encoding='utf8')):
            name = entry.get('mapOutput')
            if not name:
                continue
            key = name, entry.get('variant')
            if key in result or not re.fullmatch('[a-z]+', name):
                raise ValueError(f'Invalid report declaration in {file}')
            result[key] = entry
    return result


def unique(records):
    result = {}
    for record in records:
        key = record['key']
        if key in result or not re.fullmatch(r'[\w-][\w.-]*', key):
            raise ValueError(f'Invalid or duplicate test key {key}')
        result[key] = record
    return result


def receipt(path, mid):
    lines = [line for line in path.read_bytes().splitlines() if line.startswith(b'PASS ')]
    prefix = f'PASS {mid} '.encode()
    if len(lines) != 1 or not lines[0].startswith(prefix):
        raise ValueError(f'{path} must contain exactly one result for {mid}')
    record = json.loads(lines[0][len(prefix):])
    if not isinstance(record, (dict, list)):
        raise ValueError(f'{path} expected JSON object or array')
    return lines[0] + b'\n'


@dataclass(frozen=True)
class Job:
    run: Path
    key: str
    stage: str
    output: str
    variant: str
    ids: tuple
    status: str
    supplement: str = None

    def data(self):
        if self.status != 'passed':
            raise ValueError(f'{self.key} is {self.status} in {self.run}')
        if self.variant:
            return (self.run / self.key / 'teleports.tsv').read_bytes()
        return receipt(self.run / self.key / 'stdout.log', self.ids[0])


def jobs(run, registry, inputs):
    plan, rows = (run / f for f in ('plan.json', 'results.ndjson'))
    definitions = json.loads(plan.read_bytes())
    tests = unique(definitions['jobs'])
    results = unique(json.loads(line) for line in rows.read_bytes().splitlines())
    if tests.keys() != results.keys():
        raise ValueError(f'Unfinished or unplanned tests in {run}')
    options = definitions['options']
    inputs.append({'run': str(run), 'legacy': options['legacySuite'], 'checkout': options['root'],
                   'supplement': options.get('supplement'),
                   'plan': sha256(plan.read_bytes()).hexdigest(), 'results': sha256(rows.read_bytes()).hexdigest()})
    routed = 0
    for key, test in tests.items():
        if 'mapOutput' not in test:
            continue
        row = results[key]
        output, variant = test['mapOutput'], test.get('variant')
        rule = registry.get((output, variant))
        if not rule or any(rule.get(k) != test.get(k) for k in ('stage', 'script', 'samples', 'each')):
            raise ValueError(f'Unregistered map output for {key}')
        if any(test[k] != row[k] for k in ('stage', 'ids')):
            raise ValueError(f'Unexpected stage or match ids for {key}')
        ids = tuple(test['ids'])
        if not ids or len(set(ids)) != len(ids) or (not variant and len(ids) != 1):
            raise ValueError(f'Unexpected match count for {key}')
        if row['status'] == 'passed':
            script = str(Path(options['root']) / test['script'])
            if row['code'] != 0 or row['missing'] or row.get('signal') or row['command'][1:3] != ['--expose-gc', script]:
                raise ValueError(f'Invalid successful invocation for {key}')
        elif row['status'] not in ('failed', 'missing'):
            raise ValueError(f'Unknown test status for {key}')
        routed += 1
        yield Job(run, key, row['stage'], output, variant, ids, row['status'], options.get('supplement'))
    if not routed:
        raise ValueError(f'No map outputs in {run}')


def verify_supplement(old, job):
    log = (job.run / job.key / 'stdout.log').read_bytes().splitlines()
    observations = [json.loads(line[9:]) for line in log if line.startswith(b'OBSERVED ')]
    if len(observations) != 1:
        raise ValueError(f'Incomplete supplemental observation for {job.key}')
    proof, = observations
    error = (old.run / old.key / 'stderr.log').read_bytes()
    if proof.get('errorHash') != sha256(error).hexdigest():
        raise ValueError(f'Changed original error for {job.key}')
    target = proof['failed']
    if job.ids != (target['id'],) or not any(
            row['handle'] == target['handle'] and row['ms'] == target['ms'] for row in proof['observed']):
        raise ValueError(f'Original failure missing from supplemental evidence for {job.key}')


def load(runs, retries, registry, audit):
    selected, replaced = {}, set()
    for retry, folders in [(False, runs), (True, retries)]:
        for folder in folders:
            for job in jobs(folder.resolve(), registry, audit['inputs']):
                old = selected.get(job.key)
                if not retry:
                    if job.supplement:
                        raise ValueError(f'Supplement needs an original test result for {job.key}')
                    if old:
                        raise ValueError(f'Duplicate test run {job.key}')
                    selected[job.key] = job
                    continue
                if not old or job.key in replaced or job.ids != old.ids or job.output != old.output or job.variant != old.variant:
                    raise ValueError(f'Retry must keep the original group for {job.key}')
                replaced.add(job.key)
                if job.supplement:
                    if old.status != 'failed' or Path(job.supplement).resolve() != old.run:
                        raise ValueError(f'Wrong original result for {job.key}')
                    verify_supplement(old, job)
                if old.status == 'passed' and old.data() != job.data():
                    raise ValueError(f'Changed successful result for {job.key}')
                audit['retries'].append({'key': job.key, 'original': str(old.run), 'status': old.status,
                                         'repeat': str(job.run), 'repeatedStatus': job.status})
                if old.status != 'passed':
                    selected[job.key] = job
    if len({entry['legacy'] for entry in audit['inputs']}) != 1:
        raise ValueError('Cannot combine multiple suite versions')
    return selected.values()
