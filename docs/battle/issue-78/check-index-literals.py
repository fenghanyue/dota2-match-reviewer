"""Find literal owner/skill names in tracked player code. Run from the repository root."""
from collections import Counter
from pathlib import Path
import json
import re
import subprocess

if not __debug__:
    raise RuntimeError("Run Python with assertions enabled")

keys = set()
for path in Path('battle').glob('*/*/manifest.json'):
    entry = json.loads(path.read_text())
    keys.update([entry['id'], *entry['skills'], *entry.get('eventTalents', [])])
    keys.update(k for k in entry.get('talents', []) if k.startswith('special_bonus_unique_'))


def references(line, catalog=keys):
    snake = re.sub(r'([a-z0-9])([A-Z])', r'\1_\2', line).lower()
    for key in set(re.findall(r'[a-z0-9_]+', snake)):
        key = key.removeprefix('modifier_').removeprefix('npc_dota_hero_')
        for prefix in ('', 'has_', 'is_', 'draw_', 'show_', 'hero_', 'read_', 'project_'):
            if not key.startswith(prefix):
                continue
            k = key.removeprefix(prefix)
            while k and k not in catalog:
                k = k.rpartition('_')[0]
            if k:
                yield k
                break


sample = {'first_source', 'second_spell', 'item_gear', 'special_bonus_count'}
assert set(references('hasFirstSource drawSecondSpell modifier_item_gear_extra special_bonus_count', sample)) == sample
files = subprocess.check_output(['git', 'ls-files', '--', 'web']).decode().splitlines()
files = [name for name in files if name.endswith('.js')]
hits = Counter()
for name in files:
    for line in Path(name).read_text().splitlines():
        if line.lstrip().startswith(('/*', '*', '//')):
            continue
        hits.update((name, key) for key in references(line))
heroes = {p.parent.name for p in Path('battle/heroes').glob('*/manifest.json')}
expected = Counter({('web/talents.js', k): 1 for k in heroes})
expected['web/replay/records/slots.js', 'attribute_bonus'] = 1
assert files and keys and heroes
assert hits == expected, (hits - expected, expected - hits)
print(f'PASS {len(files)} scripts, {len(keys)} keys, {sum(hits.values())} references')
