import json
import sys
from pathlib import Path
sys.dont_write_bytecode = True
from reparse import CUE, OUT, PASSES, inspect, manifest

build = PASSES[0]
path = Path(sys.argv[1]) if len(sys.argv) > 1 else OUT / f'matrix-{build}.jsonl'
rows = [json.loads(s) for s in path.read_text().splitlines()]
catalog = manifest()
inspect(rows, build, catalog)
invalid = [rows[1:], rows + [rows[-1]]]
for name, value in [('id', 'unknown'), ('build', PASSES[1]), ('archive', '0'*64), ('sha256', 'g'*64),
                    ('cpu', -1), ('elapsed', float('inf')), ('peakKiB', True), ('bytes', 1.5),
                    ('equal', 1), ('extra', False)]:
    invalid.append([dict(rows[0], **{name: value}), *rows[1:]])
for change in [{'equal': True}, {'sha256': '0'*64}]:
    invalid.append([dict(row, **change) if row['id'] == CUE else row for row in rows])
invalid.append([dict(row, equal=True) if row['id'] == '9169591961' else row for row in rows])
for i, entries in enumerate(invalid):
    try:
        inspect(entries, build, catalog)
    except ValueError:
        continue
    raise AssertionError(f'accepted corrupt evidence {i}')
print('PASS rejected', len(invalid), 'damaged parser receipts')
