#!/usr/bin/env python3
"""Summarize Invoker-only facts on the pinned 7.42 DEM corpus.

Usage: python3 scripts/audit-invoker-specialty.py NEW_EXPORTS BASELINE_EXPORTS
Counts are evidence rows, not player targets or total ability damage.
"""
import argparse
import csv
import json
from collections import Counter, defaultdict
from pathlib import Path

STEM = 'invoker_'
COLD, GHOST, METEOR, BLAST = (STEM + name for name in
                           ('cold_snap', 'ghost_walk', 'chaos_meteor', 'deafening_blast'))
KEYS = (COLD, GHOST, METEOR, BLAST)
PASS_THROUGH = tuple(STEM + name for name in
                    ('quas', 'wex', 'exort', 'invoke', 'tornado', 'emp', 'ice_wall',
                     'sun_strike', 'forge_spirit', 'alacrity'))
STATES = ('modifier_invoker_cold_snap', 'modifier_invoker_cold_snap_freeze',
          'modifier_invoker_ghost_walk_self', 'modifier_invoker_deafening_blast_knockback',
          'modifier_invoker_deafening_blast_disarm')
HERE = Path(__file__).resolve().parent.parent


def status_counts(d, own):
    b = d['battle']
    names = b['names']
    grouped = {key: set() for key in STATES}
    for row in b['links']:
        k = names[row[2]]
        if k in grouped and row[3] == own and row[9] > row[0]:
            grouped[k].add((row[1], row[5], row[6], row[11], row[0], row[9]))
    return [len(grouped[k]) for k in STATES]


def require_unmodified(before, after):
    """Independent replay transport equality for the promised pass-through skills."""
    def rows(d):
        b = d['battle']
        names = b['names']
        c = b['casts']
        get = lambda i: names[i] if 0 <= i < len(names) else None
        key = lambda i: get(c[i][1]) if 0 <= i < len(c) else None
        source = lambda i: (c[i][0], c[i][2], c[i][5:9]) if 0 <= i < len(c) else ()
        casts = [tuple([get(r[1]), r[0], *r[2:23], get(r[23]) if len(r)>23 else None,
                        r[24] if len(r)>24 else None]) for r in c if get(r[1]) in PASS_THROUGH]
        areas = [(key(r[2]), source(r[2]), r[:2], r[3:25], get(r[25]) if len(r)>25 else None)
                 for r in b['regions'] if key(r[2]) in PASS_THROUGH]
        # Flight rows can hold dictionary indices for projectile resource names.
        flights = [(get(r[2]), source(r[6]), r[:2], r[3:6], r[7:])
                   for r in b['flights'] if r[5] in (1, 2) and get(r[2]) in PASS_THROUGH]
        return tuple(Counter(json.dumps(r, separators=(',', ':')) for r in family)
                     for family in (casts, areas, flights))
    a, b = rows(before), rows(after)
    for key, same in zip(('casts', 'areas', 'flights'), map(lambda x: x[0] == x[1], zip(a, b))):
        if not same:
            raise AssertionError(f'{after["id"]}: unchanged skill regression in {key}')


def summary(d):
    b = d['battle']
    names = b['names']
    c = b['casts']
    own = d['heroNames'].index('invoker')
    casts = {k: {i for i, row in enumerate(c) if row[2] == own and names[row[1]] == k}
             for k in KEYS}
    hit = [sum(1 for e in d['events'] if e[2] == 'damage' and e[3] == 'invoker' and e[5] == k)
           for k in KEYS]
    hero_hits = [sum(1 for h in b['hits'] if h[2]==own and h[3]>=0 and names[h[1]]==k)
                 for k in KEYS]
    land = [r for r in b['regions'] if r[2] in casts[METEOR] and (r[9] & 2048 or r[9] & 1024)]
    warning = [r for r in b['regions'] if r[2] in casts[METEOR] and r[9] & 64 and r[1] > r[0]]
    roll = [r for r in b['flights'] if r[5] == 2 and r[6] in casts[METEOR]]
    waves = [r for r in b['flights'] if r[5] == 2 and r[6] in casts[BLAST]]
    knockback = [r for r in b['moves'] if r[2] in casts[BLAST]]
    cat = defaultdict(set)
    for r in b['regions']:
        row = c[r[2]]
        if row[2] == own and names[row[1]] == STEM + 'sun_strike' and r[9] & 1024:
            cat[r[2]].add((r[4], r[5]))
    multi_sun = [len(v) for v in cat.values() if len(v) > 1]
    return [*(len(casts[k]) for k in KEYS), *status_counts(d, own),
            len(warning), len(land), len(roll), len({r[6] for r in roll}),
            len(waves), len({r[6] for r in waves}), len(knockback), *hit, *hero_hits,
            len(multi_sun), sum(multi_sun)]


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('new', type=Path)
    p.add_argument('old', type=Path)
    p.add_argument('--allow-partial', action='store_true', help='only compare available replay pairs')
    args = p.parse_args()
    source = HERE / 'docs/battle/invoker.tsv'
    with source.open(encoding='utf8') as file:
        ids = [row['比赛'] for row in csv.DictReader(file, delimiter='\t')]
    columns = ('比赛 冷却施放 幽灵施放 陨石施放 推波施放 冷却状态 短晕状态 幽灵自身状态 '
               '击退状态 缴械状态 陨石预警 陨石落地 陨石滚动 还原滚动的施放 '
               '推波数 还原推波的施放 击退位移 冷却伤害日志 幽灵伤害日志 陨石伤害日志 '
               '推波伤害日志 冷却英雄命中 幽灵英雄命中 陨石英雄命中 推波英雄命中 多落点天火施放 多落点天火圈').split()
    print('\t'.join(columns))
    total = [0]*(len(columns)-1)
    compared = 0
    for id in ids:
        a, b = args.new / (id+'.json'), args.old / (id+'.json')
        if args.allow_partial and not a.is_file():
            continue
        d = json.loads(a.read_bytes())
        if not args.allow_partial or b.is_file():
            require_unmodified(json.loads(b.read_bytes()), d)
            compared += 1
        row = summary(d)
        assert len(row) == len(total)
        total = [x+y for x,y in zip(total,row)]
        print('\t'.join(map(str,[id,*row])))
    print('\t'.join(map(str,['合计',*total])))
    assert compared>0, 'no baseline replay pairs compared'
    print(f'Compared {compared} baseline replay pairs.', file=__import__('sys').stderr)


if __name__ == '__main__':
    main()
