"""Validate raw observers against the fixed corpus without parsing a DEM."""
import bz2
import csv
import gzip
import json
from pathlib import Path
import runpy
import tempfile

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
# Exercise the same archive reader used by the extra tick diagnostics.
unpack = runpy.run_path(str(root / 'scripts/collect-battle-evidence.py'))['unpack']
with tempfile.TemporaryDirectory() as stage:
    directory = Path(stage)
    archive = directory / 'sample.dem'
    raw = b'PBDEMS2\0payload'
    for payload in (raw, bz2.compress(raw)):
        archive.write_bytes(payload)
        if unpack(archive, directory).read_bytes() != raw:
            raise ValueError('Altered decompressed observations')
    archive.write_bytes(b'bad header')
    try:
        unpack(archive, directory)
    except ValueError:
        pass
    else:
        raise AssertionError('Unrecognized archive accepted')
read = runpy.run_path(str(root / 'scripts/audit-battle-upgrades.py'))['parse_records']
line = 'id\t19\t1\t42\traw'
if read([line], 'id', {19}) != {(19, 1, 42): ('raw',)}:
    raise AssertionError('Unexpected tick identity')
for invalid in ([line.replace('id', 'other')], [line.replace('19', '20')], [line, line + '2']):
    try:
        read(invalid, 'id', {19})
    except ValueError:
        continue
    raise AssertionError('Conflicting or unrelated tick observation accepted')
innate = runpy.run_path(str(root / 'scripts/audit-battle-innates.py'))
with tempfile.TemporaryDirectory() as stage:
    folder = Path(stage)
    sample = {'id': 'sample', 'sha256': 'expected digest'}
    directory = folder / sample['id']
    directory.mkdir()
    archive = directory / 'test.gz'
    archive.write_bytes(gzip.compress(b'row'))
    info = {'id': sample['id'], 'dem': sample['sha256'],
            'sha256': {archive.name: innate['RAW']['digest'](archive)}}
    receipt = directory / 'evidence.json'
    receipt.write_text(json.dumps(info))
    assert innate['recorded'](folder, sample, 'test') == 'row'
    for key in ['id', 'dem']:
        receipt.write_text(json.dumps({**info, key: 'wrong'}))
        try:
            innate['recorded'](folder, sample, 'test')
        except ValueError:
            continue
        raise AssertionError(f'Altered receipt {key} accepted')
    receipt.write_text(json.dumps(info))
    archive.write_bytes(gzip.compress(b'other row'))
    try:
        innate['recorded'](folder, sample, 'test')
    except ValueError:
        pass
    else:
        raise AssertionError('Altered packet archive accepted')
for reader in innate['diagnostics']().values():
    reader['test']()
print(f'PASS {len(observers)} observers, {len(samples)} replays, {sum(map(len, optional.values()))} ledger observations')
