"""Join the original two report cohorts and the validated packet receipts."""
from collections import Counter
import re

from . import definitions, orders
from .records import Tables
from .registry import Registry
from .tables import BASE, FIXTURES, index, read, test


def identity(tables, mid, group, data, match, before, clock, vision, totals):
    raw, counts = data['raw'], data['targets']
    if int(match['字节']) != data['size'] or data['size'] > 67108864 or match['构建'] != data['build']:
        raise ValueError(f'{mid} inconsistent replay build or size')
    if not re.fullmatch('[a-f0-9]{64}', data['digest']) or float(match['时长秒']) != data['duration']:
        raise ValueError(f'{mid} unexpected digest or duration')
    if before and any(before[k] != match[k] for k in ('构建', '基础帧', '技能日志', '物品日志', '伤害日志')):
        raise ValueError(f'{mid} unexpected base data change')
    if any(raw[k] for k in ('missing', 'extra', 'identity', 'health')) or raw['maxMoving'] > 8:
        raise ValueError(f'{mid} unit mismatch')
    tables.rows['units'].append([
        mid, group, data['build'], data['duration'], data['bytes'], *data['counts'],
        data['samples'], data['jumps'], raw['times'], raw['units'], raw['moving'], raw['missing'], raw['extra'],
        raw['identity'], raw['health'], raw['maxMoving'], raw['max'], raw['over'], *raw['worst'][:2]])
    tables.part('matches', 0, [
        mid, before.get('字节', ''), data['size'], match['基础帧'], clock.get('frames', ''), clock.get('events', ''),
        clock.get('max', ''), before.get('追踪未识别', ''), match['追踪未识别'],
        counts['spells'], counts['attacks'], counts['ended'], counts['other']])
    tables.part('matches', 17, [
        match['技能日志'], match['物品日志'], match['已配对'], match['未配对'], match['额外'],
        vision['采样时刻'], vision['公开标记检查'], vision['隐藏头像检查'], vision['来源遮盖']])
    tables.part('matches', 30, [*(totals[field] for field in orders.ORDER_FIELDS), data['digest']])
    tables.part('items', 0, [mid])


def launches(tables, mid, q, counts, unmatched):
    if q['errors'] or q['maxPosition'] > 1 or q['maxTime'] > 70:
        raise ValueError(f'{mid} projectile origin, clock or pairing mismatch')
    if q['attacks'] + q['spells'] + q['curves'] != counts['attacks'] + counts['spells'] + counts['ended']:
        raise ValueError(f'{mid} launch and mid-flight totals differ')
    missing, first, targets = Counter(), {}, set()
    known = {tuple(row): k for k, effect in q['special'].items() for row in effect['missing']}
    for tick, ms, handle, source, target, kind, speed, particle in unmatched:
        label = ('普攻/' if kind == 0 else '技能/') + particle
        first.setdefault(label, ms)
        missing[label] += 1
        shot = (tick, ms, handle)
        targets.add(shot)
        detail = f'{label} 来源={source} 目标={target} 速度={speed}'
        tables.rows['gaps'].append([mid, known.get(shot, '—'), tick, ms, handle, '未配对的兵野发射', detail])
    unpaired = ' '.join(f'{k}×{n}@{first[k]}' for k, n in sorted(missing.items()))
    aliases = ' '.join(f'{k}×{n}' for k, n in sorted(q['resources'].items()))
    tables.part('projectiles', 0, [mid, q['shots'], q['attacks'], q['spells'], q['connections']])
    tables.part('projectiles', 5, [len(q['missing']) - len(unmatched)])
    tables.part('projectiles', 6, [len(unmatched), q['curves'], q['maxTime'], q['maxPosition'], *q['endings'][1:6]])
    tables.part('projectiles', 22, [aliases or '—', unpaired or '—'])
    return targets


def generate(work, out):
    sources, tables = Registry(), Tables()
    old = index(read(BASE / 'matches.tsv'))
    previous = {(r['比赛'], r['内部名']): r for r in read(BASE / 'map.tsv')}
    usage = {}
    for cohort, manifest in [('main', 'samples'), ('units', 'units')]:
        report = work / cohort
        entries = index(read(FIXTURES / (manifest + '.csv')), 'id')
        matches = index(read(report / 'matches.tsv'))
        vision = index(read(report / 'vision.tsv'))
        tp = index(read(report / 'teleports.tsv'))
        checks = {(r['比赛'], r['内部名']): r for r in read(report / 'map.tsv')}
        cast_totals = Counter()
        for (mid, _), row in checks.items():
            cast_totals[mid] += int(row['施放'])
        for row in read(report / 'aim.tsv'):
            mid, k = row['比赛'], row['内部名']
            if mid not in entries or checks[mid, k]['施放'] != row['施放']:
                raise ValueError(f'{mid} inconsistent cast modes for {k}')
            row['分组'] = entries[mid]['group']
            if not tables.rows['aim']:
                tables.headers['aim'] = list(row)
            tables.rows['aim'].append(list(row.values()))
            sources.on_aim(work, mid, row, tables)
        if not (matches.keys() == entries.keys() == vision.keys() == tp.keys()):
            raise ValueError(f'{cohort} incomplete match, vision or teleport report')
        if (cohort == 'main' and matches.keys() != old.keys()) or (cohort == 'units' and old.keys() & matches.keys()):
            raise ValueError('Check for reuse of validation matches')
        for mid in sorted(matches):
            data = test(work / 'proof', mid)
            data['teleport'] = tp[mid]
            usage[mid], totals = orders.check(mid, test(work / 'orders', mid), cast_totals[mid], checks, tables)
            before = old.get(mid, {})
            clock = test(work / 'clock', mid) if before else {}
            identity(tables, mid, entries[mid]['group'], data, matches[mid], before, clock, vision[mid], totals)
            shots = test(work / 'shots', mid)
            cases = sources.inputs(work, mid, checks, previous, data, shots, bool(before))
            unmatched, notes = sources.prepare(cases, shots['missing'])
            targets = launches(tables, mid, shots, data['targets'], unmatched)
            sources.evaluate(tables, cases, targets, notes)
            tables.finish_match()
    if not tables.rows['aim']:
        raise ValueError('Missing aim rows')
    latest = definitions.compare(work, sources, tables)
    tables.rows['mixed'] = orders.mixed_orders(usage, index(read(BASE / 'inventory.tsv'), '内部名'))
    tables.save(out)
    totals = Counter(r['结论'] for r in latest.values())
    print('Definitions', sum(totals.values()), dict(totals))
