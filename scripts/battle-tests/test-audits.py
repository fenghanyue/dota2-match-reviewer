"""Validate raw observers against the fixed corpus without parsing a DEM."""
import csv
from pathlib import Path
import runpy

root = Path(__file__).resolve().parents[2]
registry = runpy.run_path(str(root / 'scripts/battle-tests/audits.py'))
samples = set()
for name in ['samples', 'units']:
    with (root / f'scripts/fixtures/battle/{name}.csv').open(encoding='utf8') as data:
        samples.update(row['id'] for row in csv.DictReader(data))
observers = registry['observers']()
optional = registry['ledgers']()
for key, ids in optional.items():
    if not ids or ids - samples:
        raise ValueError(f'Unknown or empty ledger for {key}: {ids - samples}')
for owner, spec in registry['registrations']():
    directory = root / 'scripts'
    if owner != 'raw':
        directory, = (root / 'battle').glob(f'*/{owner}/audit')
    for reader in spec.get('readers', []) + spec.get('columns', []):
        source = directory / (reader['java'] + '.java')
        if not source.is_file():
            raise ValueError(f'Unowned audit source {source}')
print(f'PASS {len(observers)} observers, {len(samples)} replays, {sum(map(len, optional.values()))} ledger observations')
