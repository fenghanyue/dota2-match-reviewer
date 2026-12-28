"""Summarize Witch Doctor battle-layer evidence from a directory of real exports."""
import json
import sys
from collections import Counter
from pathlib import Path

key = 'witch_doctor'
curse, ward, shard = (key+'_'+x for x in ('maledict', 'death_ward', 'voodoo_switcheroo'))
directory = Path(sys.argv[1])
corpus = Path(__file__).resolve().parents[1] / 'docs/battle/stances.tsv'
ids = list(dict.fromkeys(line.split('\t')[0] for line in corpus.read_text().splitlines()
                         if '\twitch_doctor_voodoo_restoration\t' in line))
total = Counter()
print('比赛\t麻痹施放\t诅咒施放\t诅咒圈\t英雄诅咒\t确认爆发\t大招施放\t有效引导\t有效守卫\t魔晶施放\t魔晶变身\t守卫射弹\t已关联弹射')
for match in ids:
    filename = directory / (match + '.json')
    if not filename.is_file() and '--allow-partial' in sys.argv:
        continue
    d = json.loads(filename.read_bytes())
    n = d['heroNames'].index(key)
    b = d['battle']
    names = b['names']
    cast = {i: names[row[1]] for i, row in enumerate(b['casts']) if row[2] == n}
    cc = Counter(cast.values())
    wr = b.get('deathWards', [])
    assert all(r[0] < r[1] and r[3] == n for r in wr), match
    shots = [r for r in b['flights'] if names[r[2]] in (ward, shard) and r[5] == 1 and r[3] == n]
    vals = (
        cc[key+'_paralyzing_cask'], cc[curse], sum(cast.get(r[2]) == curse and r[6] > 0 for r in b['regions']),
        sum(names[r[2]] == 'modifier_maledict' and names[r[8]] == curse and r[3] == n for r in b['links']),
        sum(names[r[1]] == curse and r[2] == n and bool(r[12] & 2048) for r in b['hits']),
        cc[ward], sum(cast.get(r[2]) == ward and r[1] > r[0] for r in b['channels']),
        sum(r[2] == 0 for r in wr), cc[shard], sum(r[2] == 1 for r in wr), len(shots),
        sum(len(r) >= 19 and r[18] > 0 for r in shots)
    )
    total.update(dict(enumerate(vals)))
    print(match, *vals, sep='\t')
assert total
print('合计', *(total[i] for i in range(len(total))), sep='\t')
