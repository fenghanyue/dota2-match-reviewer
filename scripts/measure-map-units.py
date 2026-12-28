"""Join independent DEM checks and the two measure-battle reports.

Run with WORK and an output directory. WORK contains main/ and units/ reports,
proof/, shots/, echoes/, objects/, connections/, orders/, strikes/ and blocks/
results and clock/ comparisons to v0.7.0.
See docs/battle/full-map/README.md for the reproducible commands.
"""
import argparse
import csv
from collections import Counter
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
FIXTURES = ROOT / 'scripts/fixtures/battle'
BASE = ROOT / 'docs/battle/7.42'
OBJECTS = {'undying_tombstone', 'broodmother_spin_web', 'elder_titan_ancestral_spirit',
           'snapfire_firesnap_cookie'}
BOUNCES = {'arc_warden_spark_wraith', 'storm_spirit_overload', 'witch_doctor_maledict'}
FALCON = 'kez_falcon_rush'
BEDLAM = 'dark_willow_bedlam'
STRIKE = 'monkey_king_boundless_strike'
STRIKE_COLUMNS = ('到达帧 施法者 偷取 魔晶 指令帧 施放毫秒 落棍毫秒 点击距离 点击方向偏差度 '
                  '之前同向指令帧 之前偏差度 实测长度 特效半宽 显示半宽 两端最大偏差 起点朝向差度 '
                  '接触特效 中心超出半宽 最多超出')
CONNECTIONS = {'spirit_breaker_charge_of_darkness', 'huskar_life_break', 'wisp_tether'}
ORDER_FIELDS = ('total', 'point', 'unit', 'other', 'missing', 'raw', 'bound', 'self')
ORDER_COLUMNS = '施放行 点地候选 单位候选 其他指令 缺指令 原始指令核对 单位指令与日志同名 其中自己'
EFFECTS = OBJECTS | BOUNCES | CONNECTIONS | {FALCON, STRIKE, BEDLAM, 'item_power_treads', 'item_phase_boots', 'item_sphere',
                              'luna_moon_glaive', 'hoodwink_acorn_shot'}


def read(path):
    with path.open(encoding='utf-8', newline='') as f:
        return list(csv.DictReader(f, delimiter=',' if path.suffix == '.csv' else '\t'))


def index(records, key='比赛'):
    table = {r[key]: r for r in records}
    if len(table) != len(records):
        raise ValueError(f'Duplicate {key}')
    return table


def test(folder, mid):
    status, match, line = (folder / (mid + '.pass')).read_text().strip().split(' ', 2)
    if (status, match) != ('PASS', mid):
        raise ValueError(f'{mid} invalid result in {folder}')
    return json.loads(line)


def form_changes(work):
    # A cast can contribute to multiple rows. Keep each condition separate,
    # including definitions that still lack a sample for a changed mechanic.
    def forms(folder):
        rows = read(folder / 'forms.tsv')
        data = {(r['内部名'], r['变体或条件']): r for r in rows}
        if len(rows) != len(data):
            raise ValueError(f'Duplicate condition in {folder}')
        return data

    baseline, current, extra = map(forms, (BASE, work / 'main', work / 'units'))
    fields = '实例 目标句柄 区域 弹道 施放专项数 施放专项符合'.split()
    rows = []
    for key in sorted(baseline.keys() | current.keys() | extra.keys()):
        old, main, new = (data.get(key, {}) for data in (baseline, current, extra))
        if old and old['来源'] == '版本定义' and not main:
            raise ValueError(f'Missing definition {key}')
        if int(new.get('实例', 0)) and not int(main.get('实例', 0)):
            reason = '补到样本' if main else '新组合'
        elif any(old.get(col) != main.get(col) for col in (*fields, '结论')):
            reason = '同局变化'
        elif key[0] in EFFECTS:
            reason = '本轮机制'
        else:
            continue
        rows.append([*key, reason, (main or new or old)['来源'],
                     *[data.get(col, 0) for data in (old, main, new) for col in fields],
                     main.get('举例', ''), new.get('举例', ''), main.get('结论', '—'), new.get('结论', '—')])
    header = '内部名 变体或条件 类别 来源 ' + ' '.join(prefix + field for prefix in ('原', '现', '追加')
                                                    for field in fields)
    return header + ' 现举例 追加举例 现结论 追加结论', rows


def write(folder, name, columns, rows):
    header = columns.split()
    with (folder / (name + '.tsv')).open('w', newline='', encoding='utf-8') as f:
        writer = csv.writer(f, delimiter='\t', lineterminator='\n')
        writer.writerow(header)
        for row in rows:
            if len(row) != len(header):
                raise ValueError(f'{name} invalid row for {row[0]}')
            # Last column is descriptive. Keep TSVs readable in a diff
            # when no extra detail is available for an observation.
            writer.writerow([*row[:-1], '—' if row[-1] == '' else row[-1]])
    print(name, len(rows))


def mixed_orders(usage, inventory):
    """Count both order types across matches, then split by upgrades at cast time."""
    behavior = json.loads((ROOT / 'scripts/battle-behavior-7.42.json').read_text())
    groups, examples = {}, {}
    seen = {'point': set(), 'unit': set()}
    # Keep examples independent of the order in which cohorts are loaded.
    for mid, rows in sorted(usage.items()):
        for row in rows:
            k, bits = row['key'], row['bits']
            groups.setdefault((k, bits), Counter()).update({f: row[f] for f in ORDER_FIELDS})
            for mode, name in [('point', 'firstPoint'), ('unit', 'firstUnit')]:
                if row[mode]:
                    seen[mode].add(k)
                    examples.setdefault((k, bits, mode), f"{mid}@{row[name]}")

    result = []
    for (k, bits), counts in sorted(groups.items()):
        if k not in seen['point'] or k not in seen['unit']:
            continue
        # For example, Keen Conveyance has orders in the DEM but no entry
        # in the base behavior table. Keep the definition columns unknown.
        flags = int(behavior[k][0]) if k in behavior else None
        modes = ['—' if flags is None else int(bool(flags & bit)) for bit in (16, 8)]
        result.append([k, inventory[k]['名称'], *modes,
                       int(bool(bits & 2)), int(bool(bits & 4)), *(counts[f] for f in ORDER_FIELDS),
                       examples.get((k, bits, 'point'), '—'), examples.get((k, bits, 'unit'), '—')])
    return result


def generate(work, out):
    old = index(read(BASE / 'matches.tsv'))
    previous = {(r['比赛'], r['内部名']): r for r in read(BASE / 'map.tsv')}
    units, games, shots, bounces, items, objects, gaps = [], [], [], [], [], [], []
    echoes, connections, blocks, aim, delayed, strikes = [], [], [], [], [], []
    wisps = []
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
            aim.append(row)
            if k == STRIKE:
                facts = test(work / 'strikes', mid)
                if len(facts) != int(row['施放']) or row['施放'] != row['点地候选']:
                    raise ValueError(f'{mid} strike or order count mismatch')
                for fact in facts:
                    strikes.append([mid, *fact])
                    info = dict(zip(STRIKE_COLUMNS.split(), fact, strict=True))
                    if (float(info['点击方向偏差度']) > 1 and not info['之前同向指令帧']
                            and float(info['起点朝向差度']) > 1):
                        gaps.append([mid, k, info['到达帧'], info['施放毫秒'], info['施法者'],
                                     '落棍特效方向与起点朝向及点击均有出入',
                                     f"点击偏差 {info['点击方向偏差度']}°，起点朝向偏差 {info['起点朝向差度']}°"])
        if not (matches.keys() == entries.keys() == vision.keys() == tp.keys()):
            raise ValueError(f'{cohort} incomplete match, vision or teleport report')
        if (cohort == 'main' and matches.keys() != old.keys()) or (cohort == 'units' and old.keys() & matches.keys()):
            raise ValueError('Check for reuse of validation matches')
        for mid in sorted(matches):
            d = test(work / 'proof', mid)
            inputs = test(work / 'orders', mid)
            usage[mid] = inputs['usage']
            totals, per_key = Counter(), Counter()
            for row in usage[mid]:
                if (row['total'] != row['point'] + row['unit'] + row['other'] + row['missing']
                        or row['raw'] != row['point'] + row['unit']
                        or not 0 <= row['self'] <= row['bound'] <= row['unit']):
                    raise ValueError(f"{mid} unmatched orders for {row['key']} with upgrade flags {row['bits']}")
                totals.update({field: row[field] for field in ORDER_FIELDS})
                per_key[row['key']] += row['total']
            if totals['total'] != cast_totals[mid] or any(
                    int(checks[mid, k]['施放']) != total for k, total in per_key.items()):
                raise ValueError(f'{mid} inconsistent cast totals by upgrade')
            for order in inputs['delayed']:
                delayed.append([mid, *order])
            a, v, before = matches[mid], vision[mid], old.get(mid, {})
            r, f, b, bear = (d[k] for k in ('raw', 'targets', 'boots', 'bears'))
            if int(a['字节']) != d['size'] or d['size'] > 67108864 or a['构建'] != d['build']:
                raise ValueError(f'{mid} inconsistent replay build or size')
            if not re.fullmatch('[a-f0-9]{64}', d['digest']) or float(a['时长秒']) != d['duration']:
                raise ValueError(f'{mid} unexpected digest or duration')
            if before and any(before[k] != a[k] for k in ('构建', '基础帧', '技能日志', '物品日志', '伤害日志')):
                raise ValueError(f'{mid} unexpected base data change')
            if any(r[k] for k in ('missing', 'extra', 'identity', 'health')) or r['maxMoving'] > 8:
                raise ValueError(f'{mid} unit mismatch')
            units.append([mid, entries[mid]['group'], d['build'], d['duration'], d['bytes'], *d['counts'],
                          d['samples'], d['jumps'], r['times'], r['units'], r['moving'], r['missing'], r['extra'],
                          r['identity'], r['health'], r['maxMoving'], r['max'], r['over'], *r['worst'][:2]])
            c = test(work / 'clock', mid) if before else {}
            games.append([mid, before.get('字节', ''), d['size'], a['基础帧'], c.get('frames', ''), c.get('events', ''),
                          c.get('max', ''), before.get('追踪未识别', ''), a['追踪未识别'], f['spells'], f['attacks'],
                          f['ended'], f['other'], f['glaives'], f['bounces'], f['acorns'], f['acornTargets'],
                          a['技能日志'], a['物品日志'], a['已配对'], a['未配对'], a['额外'],
                          v['采样时刻'], v['公开标记检查'], v['隐藏头像检查'],
                          v['来源遮盖'], tp[mid]['施放'], tp[mid]['有引导'], tp[mid]['起点差超过70毫秒'],
                          tp[mid]['终点差超过70毫秒'], *(totals[field] for field in ORDER_FIELDS), d['digest']])
            q = test(work / 'shots', mid)
            if q['errors'] or q['maxPosition'] > 1 or q['maxTime'] > 70:
                raise ValueError(f'{mid} projectile origin, clock or pairing mismatch')
            if q['attacks'] + q['spells'] + q['curves'] != f['attacks'] + f['spells'] + f['ended']:
                raise ValueError(f'{mid} launch and mid-flight totals differ')
            expected = {k for k in CONNECTIONS if (mid, k) in checks and int(checks[mid, k]['施放'])}
            links = test(work / 'connections', mid) if expected else {}
            # The raw scan also includes a short charge that stops before
            # a target state exists. Require the complete independent tuple.
            stopped = links.get('spirit_breaker_charge_of_darkness', {}).get('stopped', [])
            unmatched = q['missing'].copy()
            for packet in stopped:
                if unmatched.count(packet) != 1:
                    raise ValueError(f'{mid} unmatched charge marker {packet}')
                unmatched.remove(packet)
            missing = Counter()
            first = {}
            known = {tuple(row): k for k, effect in q['special'].items() for row in effect['missing']}
            targets = set()
            for tick, ms, handle, source, target, kind, speed, particle in unmatched:
                label = ('普攻/' if kind == 0 else '技能/') + particle
                first.setdefault(label, ms)
                missing[label] += 1
                shot = (tick, ms, handle)
                targets.add(shot)
                detail = f'{label} 来源={source} 目标={target} 速度={speed}'
                gaps.append([mid, known.get(shot, '—'), tick, ms, handle, '未配对的兵野发射', detail])
            unpaired = ' '.join(f'{k}×{n}@{first[k]}' for k, n in sorted(missing.items()))
            w = q['wisps']
            flights = checks.get((mid, BEDLAM), {})
            if (w['seen'] != w['paired'] or w['paired'] != int(flights.get('有时长飞行', 0))
                    or w['paired'] != int(flights.get('按时可查飞行', 0))):
                raise ValueError(f'{mid} Bedlam flights differ from raw launches')
            for fact in w['removed']:
                wisps.append([mid, *fact])
            aliases = ' '.join(f'{k}×{n}' for k, n in sorted(q['resources'].items()))
            shots.append([mid, q['shots'], q['attacks'], q['spells'], q['connections'], len(stopped), len(unmatched), q['curves'],
                          q['maxTime'], q['maxPosition'], *q['endings'][1:6], q['moon'], q['acorn'],
                          q['damage']['luna_moon_glaive'][1], q['damage']['hoodwink_acorn_shot'][1],
                          w['seen'], w['creeps'], len(w['removed']), aliases or '—', unpaired or '—'])
            for k, t in sorted(q['special'].items()):
                if k not in BOUNCES or t['seen'] != t['paired'] + len(t['missing']):
                    raise ValueError(f'{mid} {k} inconsistent projectile sample')
                prior = previous.get((mid, k), {})
                bounces.append([mid, k, t.get('level', ''), t['first'], t['seen'], t['before'],
                                prior.get('有时长飞行', ''), t['paired'], t['creeps'], t['bound'], t['hits'],
                                t['maxTime'], t['maxPosition'], sum(q['damage'][k]), q['damage'][k][1],
                                len(t['missing'])])
                for tick, ms, handle in t['missing']:
                    if (tick, ms, handle) not in targets:
                        gaps.append([mid, k, tick, ms, handle, '未配对的发射', ''])
            if (mid, FALCON) in checks:
                e = test(work / 'echoes', mid)
                row = checks[mid, FALCON]
                if int(row['施放']) != e['casts'] or int(row['有时长飞行']) != e['paired']:
                    raise ValueError(f'{mid} Falcon Rush cast or flight count')
                prior = previous.get((mid, FALCON), {})
                echoes.append([mid, e['casts'], e['shots'], e['particles'], e['unique'],
                               prior.get('有时长飞行', ''), e['paired'], e['creeps'], e['buffs'], e['aims'],
                               e['near'], e['max'], e['damage'], len(e['gaps'])])
                for tick, ms, particle, reason in e['gaps']:
                    gaps.append([mid, FALCON, tick, ms, particle, reason, ''])
            shield = test(work / 'blocks', mid)
            same_tick = {(t, owner, key) for t, _, owner, key, _ in shield['near']}
            if set(links) != expected or sum(t['unitMarkers'] for t in links.values()) != q['connections']:
                raise ValueError(f'{mid} connection keys or creep movement packets differ')
            for k, t in sorted(links.items()):
                current = checks[mid, k]
                if int(current['施放']) != t['casts'] or t['segments'] != t['shown'] + len(t['unseen']):
                    raise ValueError(f'{mid} {k} connection coverage')
                connections.append([mid, k, t['casts'], t['stolen'], t['bound'], len(t['misses']),
                                    t['segments'], t['heroes'], t['units'], t['others'], t['switches'],
                                    t['retargets'], t['overlap'], t['markers'], t['unitMarkers'], t['clipped'],
                                    t['shown'], len(t['unseen']), t['checks'], t['slow'], current['专项符合'],
                                    current['待查次数和首次毫秒']])
                for tick, ms, handle, reason in t['misses']:
                    if (tick, handle, k) in same_tick:
                        reason += '，同帧目标的林肯法球触发自身抵挡'
                    gaps.append([mid, k, tick, ms, handle, '缺少持续连线', reason])
                for tick, ms, handle, unit in t['unseen']:
                    gaps.append([mid, k, tick, ms, handle, '连线取样时端点不可见', unit])
            if (shield['particles'] != shield['heroes'] + shield['roshan'] + shield['others']
                    or shield['others'] != len(shield['nonRoster'])
                    or shield['heroes'] != shield['triggered'] + len(shield['unmatched'])
                    or shield['eligible'] != shield['manual'] + shield['triggered'] + len(shield['unused'])
                    or shield['triggered'] != shield['shown'] + len(shield['unshown'])):
                raise ValueError(f'{mid} inconsistent immunity effects, cooldowns or block markers')
            blocks.append([mid, shield['particles'], shield['roshan'], shield['others'], shield['heroes'],
                           shield['changes'], shield['eligible'], shield['manual'], shield['activations'],
                           shield['triggered'], shield['shown'], shield['charges'], shield['leaps'],
                           len(shield['unmatched']), len(shield['unused']), len(shield['unshown'])])
            for tick, ms, owner, unit in shield['nonRoster']:
                gaps.append([mid, 'item_sphere', tick, ms, owner, '非阵容单位的抵挡特效', unit])
            for tick, ms, owner, hero, count in shield['unmatched']:
                gaps.append([mid, 'item_sphere', tick, ms, owner, '抵挡特效缺少唯一自身物品', f'{hero} 候选{count}'])
            for tick, ms, owner, item in shield['unused']:
                gaps.append([mid, 'item_sphere', tick, ms, f'{owner}/{item}', '自身冷却缺少匹配特效', ''])
            for tick, ms, owner in shield['unshown']:
                gaps.append([mid, 'item_sphere', tick, ms, owner, '抵挡取样时英雄不可见', ''])
            key = mid, 'item_phase_boots'
            phase = checks.get(key, {})
            uses, ok = (int(phase.get(k, 0)) for k in ('专项目标', '专项符合'))
            reasons = phase.get('待查次数和首次毫秒', '—')
            cut = sum(map(int, re.findall(r'专项/终场截断×(\d+)@', reasons)))
            prior = previous.get(key, {}).get('专项符合', '0') if before else ''
            items.append([mid, uses, prior, ok, cut, uses - ok - cut, bear['uses'], bear['attached'],
                          b['uses'], b['events'], b['packets'], b['multiple'], b['rapid'], b['observed'], b['rotations'],
                          b['matched'], b['netZero'], b['shifted'], len(b['gaps']),
                          sum(abs(n) for _, n in b['unpaired']), reasons])
            for clock in bear['gaps']:
                gaps.append([mid, key[1], '', clock, '', '熊灵状态时段', ''])
            for token, reason, *detail in b['gaps']:
                tick, unit = token.split('/', 1)
                gaps.append([mid, 'item_power_treads', tick, '', unit, reason, ' '.join(map(str, detail))])
            for token, count in b['unpaired']:
                tick, unit = token.split('/', 1)
                gaps.append([mid, 'item_power_treads', tick, '', unit, '日志次数减导出次数', count])
            expected = {k for k in OBJECTS if (mid, k) in checks and int(checks[mid, k]['施放'])}
            if not expected:
                continue
            facts = test(work / 'objects', mid)
            if set(facts) != expected:
                raise ValueError(f'{mid} object keys differ')
            for k in sorted(facts):
                o = facts[k]
                check = checks[mid, k]
                counted = o['ends'] + o['deaths'] + o['other'] + o['clipped'] + len(o['gaps'])
                if int(check['施放']) != o['uses'] or o['uses'] != counted:
                    raise ValueError(f'{mid} {k} unaccounted uses')
                prior = previous.get((mid, k), {})
                objects.append([mid, k, o['uses'], prior.get('区域', ''), check['区域'], check['有时长飞行'],
                                check['位移'], prior.get('专项符合', ''), check['专项符合'], o['heroHops'], o['self'],
                                o['other'], o['creepTargets'], o['copied'], o['shown'], o['starts'], o['ends'],
                                o['deaths'], o['clipped'], len(o['gaps'])])
                for tick, ms, reason in o['gaps']:
                    gaps.append([mid, k, tick, ms, '', reason, ''])

    inventory = index(read(BASE / 'inventory.tsv'), '内部名')
    latest = index(read(work / 'main/inventory.tsv'), '内部名')
    changed = [[k, r['类型'], inventory.get(k, {}).get('结论', ''), r['结论'], r['理由或待查']]
               for k, r in sorted(latest.items()) if k in EFFECTS or inventory.get(k, {}).get('结论') != r['结论']]
    if inventory.keys() - latest.keys():
        raise ValueError('Missing definitions')
    # Compare the same 133 games, even for an ability whose overall status
    # stays partial. Passive bounces often have no preceding active cast.
    effects = []
    columns = '全部实例 专项目标 专项符合 区域数 召唤物 总段 未归属段 位移实例 终局截断 独立开关与触发'
    for cohort, folder in [('v0.7.0', BASE), ('main', work / 'main'), ('units', work / 'units')]:
        fields = index(read(folder / 'fields.tsv'), '内部名')
        if cohort != 'v0.7.0':
            ids = index(read(folder / 'matches.tsv'))
            if sum(r[9] for r in blocks if r[0] in ids) != int(fields['item_sphere']['自身抵挡']):
                raise ValueError(f'{cohort} independent item block count')
        for name in sorted(EFFECTS):
            effects.append([name, inventory[name]['名称'], cohort, *(fields[name][c] for c in columns.split())])
    out.mkdir(parents=True, exist_ok=True)
    write(out, 'aim', ' '.join(aim[0]), [list(row.values()) for row in aim])
    write(out, 'mixed', f'内部名 名称 定义点地 定义单位 神杖 魔晶 {ORDER_COLUMNS} 点地举例 单位举例',
          mixed_orders(usage, inventory))
    write(out, 'delayed', '比赛 内部名 指令帧 到达帧 毫秒 相隔帧 施法者 技能编号 指令序号 指令类型 单位目标', delayed)
    write(out, 'strikes', '比赛 ' + STRIKE_COLUMNS, strikes)
    write(out, 'units', '比赛 分组 构建 时长秒 轨迹字节 近战 远程 旗兵 攻城车 普通野怪 远古 肉山 魔方 轨迹点 跳变 '
          '取样时刻 单位核对 同帧更新 缺少 多出 身份差异 血条差异 更新帧最大距离 全样本最大距离 距离超8 最大差毫秒 最大差句柄', units)
    write(out, 'matches', '比赛 原字节 现字节 基础帧 校时帧 校时事件 最大校正毫秒 原追踪未识别 现追踪未识别 '
          '技能目标 普攻目标 中途失效 其他目标 月刃 月刃追踪兵野 爆栗出击 爆栗追踪兵野 技能日志 物品日志 已配对 未配对 额外 '
          '视野时刻 公开标记检查 隐藏头像检查 来源遮盖 回城使用 有引导 起点差超70毫秒 终点差超70毫秒 '
          f'{ORDER_COLUMNS} 紧凑文件SHA256', games)
    write(out, 'projectiles', '比赛 兵野发射 普攻配对 技能配对 移动消息 原地结束的冲刺 发射未配对 另有曲线 最大时间差毫秒 最大起点距离 '
          '估算抵达 躲避 目标消失或超时 对应伤害 终场截断 月刃发射 爆栗发射 月刃伤害日志 爆栗伤害日志 '
          '作祟发射 作祟追踪兵野 作祟同帧消失 对应资源 未配对次数和首发毫秒', shots)
    write(out, 'wisps', '比赛 到达帧 发射毫秒 弹道编号 精灵编号 目标编号 技能编号 起点X 起点Y 结束毫秒 结束类型 兵野目标 特效', wisps)
    write(out, 'bounces', '比赛 内部名 天赋学习帧 首发毫秒 原始发射 其中未见天赋 原有时长飞行 发射配对 其中兵野 '
          '绑定幽魂 起点同帧伤害 最大时间差毫秒 最大起点距离 同名伤害日志 其中兵野伤害 待查', bounces)
    write(out, 'echoes', '比赛 施放 匿名发射 残影 唯一起点 原有时长飞行 发射配对 其中兵野 同源状态 '
          '目标可查 目标距离至多1 最大目标距离 同名伤害日志 待查', echoes)
    write(out, 'connections', '比赛 内部名 施放 其中偷取 同帧自身状态 缺连线施放 连线段 英雄目标 兵野目标 其他目标 '
          '多段施放 换目标 旧状态晚移除 移动消息 其中兵野 终场截断 画面可查段 端点不可见 取样时刻 牺牲减速 '
          '施放专项符合 待查次数和首次毫秒', connections)
    write(out, 'blocks', '比赛 抵挡特效 肉山 其他单位 阵容英雄 冷却记录 主栏就绪后冷却 同帧主动使用 主动施放 '
          '自身抵挡 画面可查 同帧暗影冲刺 同帧牺牲 仅有英雄特效 仅有自身冷却 英雄不可见', blocks)
    write(out, 'items', '比赛 相位鞋使用 原符合 现符合 终场截断 其余待查 熊灵使用 熊灵跟随 假腿日志 假腿导出 '
          '分组 多次切换组 组内多次使用 前后可查 轮换符合 血蓝直接符合 其中转回原属性 同时转属性 待查组 日志差异 相位鞋明细', items)
    write(out, 'objects', '比赛 内部名 施放 原区域 现区域 有时长飞行 位移 原专项符合 现专项符合 英雄饼干 其中自身 '
          '阵容外或未知目标 其中兵野 其他英雄施放灵体游魂 单一主体或位移 出场或起跳 全程符合 空中阵亡 终场截断 待查', objects)
    write(out, 'gaps', '比赛 内部名 到达帧 毫秒 实体与物品 原因 补充数据', gaps)
    write(out, 'effects', '内部名 名称 样本 ' + columns, effects)
    write(out, 'changes', '内部名 类型 原结论 现结论 理由或待查', changed)
    write(out, 'forms', *form_changes(work))
    totals = Counter(r['结论'] for r in latest.values())
    print('Definitions', sum(totals.values()), dict(totals))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('work', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    generate(args.work, args.output)
