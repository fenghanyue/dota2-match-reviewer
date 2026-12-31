"""Compare compact exports, opt-in counters and non-roster callbacks."""
import csv
import gzip
import json
import runpy

from .metrics import IDS, ROOT, VERSIONS, check, compare, groups, middle, number, read, table, unique

SUITE = runpy.run_path(str(ROOT / 'scripts/benchmark-replay-suite.py'))


def identities(output):
    """A measurement must retain the original fixture's compact export."""
    rows = groups(read(output / 'desktop-baseline.jsonl'), id=IDS, build=('before',))
    return {match: unique([(r['sha256'], r['bytes']) for r in rows[match, 'before']], match)
            for match in IDS}


def inputs():
    hashes = {}
    for file in ('samples', 'units', 'extra'):
        with (ROOT / 'scripts/fixtures/battle' / (file + '.csv')).open() as stream:
            hashes.update({r['id']: r['sha256'] for r in csv.DictReader(stream)})
    return hashes


def profiles(path, manifest, rows):
    data = []
    for trial in rows:
        expected = f"{trial['id']}-{trial['round']}.json.gz"
        check(trial['profile'] == expected, 'profile name mismatch')
        with gzip.open(path / expected) as stream:
            snapshot = json.load(stream)
        SUITE['PROFILE']['validate'](snapshot, manifest)
        data.append(snapshot)
    for field in ('installed', 'executed', 'observed', 'inactive', 'active'):
        unique([report[field] for report in data], 'profile field ' + field)
    return data


def exclusive(snapshot, keys):
    return sum(row['selfMs'] for row in snapshot['owners'] if row['name'] in keys)


def desktop(output, reference):
    directory = output / 'desktop-paired'
    builds = (*VERSIONS, 'profile')
    pairs = groups(read(directory / 'rounds.jsonl'), id=IDS, build=builds)
    manifest = {p.parent.name: p.parents[1].name for p in (ROOT / 'battle').glob('*/*/manifest.json')}
    heroes = {k for k, kind in manifest.items() if kind == 'heroes'}
    archives = inputs()
    speed, activation, overhead, costs, details = [], [], [], [], []
    for match in IDS:
        a, b, c = (pairs[match, v] for v in builds)
        for row in a + b + c:
            label = (match, row['round'], row['build'])
            check((row['sha256'], row['bytes']) == reference[match], f'different output {label}')
            check(row['archive'] == archives[match], f'wrong replay {label}')
            expected = SUITE['sequence'](row['round']).index(row['build']) + 1
            check(row['position'] == expected, f'run order {label}')
            for field in ('elapsed', 'cpu', 'peakKiB'):
                number(row[field])
        roster = set(unique([r['roster'] for r in a + b + c], 'roster ' + match))
        check(len(roster) == 10 and roster <= heroes, 'wrong roster ' + match)
        series = profiles(directory, manifest.keys(), c)
        active = set(series[0]['active'])
        check(roster <= active, 'roster missing in profile ' + match)
        outside = (heroes & active) - roster
        inactive = heroes - active
        counts = [sum(manifest[k] == kind for k in active) for kind in ('heroes', 'items', 'units')]
        check(sum(counts) == len(active), 'unclassified owner')
        speed.append([match, compare(a, b, 'elapsed', digits=3), compare(a, b, 'cpu', digits=3),
                      compare(a, b, 'peakKiB', 1024, 1), f'{reference[match][1]:,}'])
        overhead.append([match, compare(b, c, 'elapsed', digits=3), compare(b, c, 'peakKiB', 1024, 1)])
        activation.append([match, len(active), *counts, len(series[0]['installed']), len(inactive),
                           '、'.join(sorted(outside)) or '无'])
        for k in sorted(outside):
            own = 'hero.' + k
            ms = middle(series, lambda snapshot: exclusive(snapshot, {own}))
            calls = middle(series, lambda d: sum(t['calls'] for t in d['owners'] if t['name'] == own))
            share = middle(series, lambda d: exclusive(d, {own}) / d['elapsedMs'])
            details.append([match, k, int(calls), f'{ms:,.3f}', f'{share * 100:.4f}%'])
        for snapshot in series:
            check(not any(r['name'].split('.')[0] == 'hero' and r['name'].split('.')[1] in inactive
                          for r in snapshot['modules']), 'inactive hero received a callback')
        def cost(kind):
            return middle(series, lambda d: sum(r['share'] for r in d['owners']
                                                if r['name'].startswith(kind + '.'))) * 100
        costs.append([match] + [f'{cost(k):.3f}%' for k in ('hero', 'item', 'unit', 'event')])
    result = ['## 桌面解析', table(['比赛', '总秒数', 'CPU 秒数', '峰值 RSS MiB', '两版 JSON 字节'], speed),
              '每轮启动独立的 Java 进程并写完紧凑文件。CPU 秒数为用户态和内核态之和。'
              '进程驻留内存（RSS）取每次运行的最大值。逐轮核对五局的原始文件摘要和输出摘要。',
              '### 诊断开销', '以下对比同一新版关闭和开启诊断的结果。三轮分别轮换原版、新版、开诊断新版的运行位置。',
              table(['比赛', '关闭 → 开启，秒', '关闭 → 开启，峰值 RSS MiB'], overhead),
              '### 单局实际调用', '启用数取已安装或有计时调用的来源并集。只在目录里观察到的键单列在原始记录的 '
              '`observed` 中。安装列只计算建立订阅的来源。逐轮检查停用英雄的专项调用数和自身计时均为零。'
              '静态目录、文件读取和按键查找仍有成本，计在进程和公共模块内。',
              table(['比赛', '启用', '英雄', '物品', '其他单位', '安装', '停用英雄', '阵容外英雄'], activation),
              '下表按每轮解析总时间计算各类专项的自身时间占比。其余为解码、采样、索引、分发、输出等公共步骤。',
              table(['比赛', '英雄', '物品', '其他单位', '无主事件'], costs)]
    if details:
        result.extend(['原始事件涉及阵容以外的英雄时，另计这些来源的实测开销。',
                       table(['比赛', '来源', '调用', '自身毫秒', '占比'], details)])
    return result
