"""Compute percentiles per trial, then compare medians of matched trials."""
import json
import subprocess

from .metrics import IDS, ROOT, VERSIONS, check, compare, groups, middle, number, p95, read, table, unique

ZOOMS = (2, 4, 8)
CHOICES = (False, True)
OBSERVATIONS = {'round', 'build', 'drag', 'frames', 'playback', 'updatesPerSecond', 'rafPerSecond',
                'heap', 'modules', 'retained', 'ready'}


def validate_web(row):
    check(row['roster'] == 10, 'incomplete page')
    for key in ('ready', 'updatesPerSecond', 'rafPerSecond', 'heap'):
        number(row[key])
    for key, length in [('drag', 80), ('frames', 180), ('playback', None)]:
        values = row[key]
        check(length is None or len(values) == length, f'incomplete {key}')
        p95(values)
    check(type(row['all']) is bool and ('retained' in row) == row['all'], 'invalid heap coverage')
    if row['all']:
        check(len(row['retained']) == 3, 'missing heap snapshots')
        for value in row['retained']:
            number(value)
    if row['build'] == 'new':
        modules = row['modules']
        check(modules and modules == sorted(set(modules)), 'invalid browser modules')


def browser(output):
    rows = read(output / 'web-paired.jsonl.gz')
    pairs = groups(rows, id=IDS, zoom=ZOOMS, all=CHOICES, build=VERSIONS)
    original = groups(read(output / 'web-baseline.jsonl.gz'), id=IDS, zoom=ZOOMS,
                      all=CHOICES, build=('baseline',))
    chromium = unique([r['chromium'] for r in rows], 'browser version')
    playback, memory, workload = [], [], []
    for match in IDS:
        for zoom in ZOOMS:
            for all_on in CHOICES:
                key = match, zoom, all_on
                a, b = (pairs[*key, version] for version in VERSIONS)
                for row in a + b + original[*key, 'baseline']:
                    validate_web(row)
                # The playback operation, frame start, position and every
                # independently supplied owner probe must be identical.
                unique([{k: v for k, v in r.items() if k not in OBSERVATIONS}
                        for r in a + b + original[*key, 'baseline']], key)
                title = [match, str(zoom) + '×', '全选' if all_on else '默认']
                playback.append(title + [compare(a, b, 'ready', digits=0),
                                         compare(a, b, 'updatesPerSecond'),
                                         compare(a, b, lambda r: p95(r['playback'])),
                                         int(middle(b, lambda r: len(r['modules'])))])
                workload.append(title + [compare(a, b, lambda r: p95(r['frames'])),
                                         compare(a, b, lambda r: p95(r['drag'])),
                                         compare(a, b, 'heap', 2**20, 1)])
                if all_on:
                    memory.append(title[:2] + [compare(a, b, lambda r: r['retained'][i], 2**20, 2)
                                                for i in range(3)])
    return ['## 正式录像页', f'Chromium {chromium}，393×852 视口，像素比 2，每轮新页面。'
            '启动计至阵容可用后两次动画帧回调。全选包括技能、物品、可选事件组与攻击。'
            '连续播放六秒，计入真实更新与强制布局。刷新率取播放更新次数除以实际秒数。索引列统计新版页面本局建立的来源数。',
            table(['比赛', '镜头', '筛选', '就绪毫秒', '播放更新/秒', '更新 P95 毫秒', '索引'], playback),
            '### 固定步进与拖动', '固定步进按每秒 30 次定位共 180 次。另有 80 次跨时段跳转。'
            '堆为播放结束、主动回收之前的 JavaScript 堆读数。',
            table(['比赛', '镜头', '筛选', '步进 P95 毫秒', '跳转 P95 毫秒', '播放后 MiB'], workload),
            '### 全选后的连续扫描', '每次扫描按原序跳转 100 次后回到同一团战时刻。'
            '三列均在请求垃圾回收后读 JavaScript 堆，数值不含浏览器其他进程。',
            table(['比赛', '镜头', '初始 MiB', '100 次 MiB', '200 次 MiB'], memory)]


def player(output, reference):
    file = output / 'player-profile.jsonl.gz'
    # Reuse the profiler's own accounting checks including event counts, input
    # hash, visual signature, off/on order and active module membership.
    subprocess.run(['node', '-e', """
const {audit} = require('./scripts/profile-player.cjs');
const raw = require('node:zlib').gunzipSync(require('node:fs').readFileSync(process.argv[1]));
audit(raw.toString('utf8').trim().split('\\n').map(JSON.parse));
""", str(file.resolve())], cwd=ROOT, check=True)
    rows = read(file)
    pairs = groups(rows, enabled=CHOICES)
    match = rows[0]['id']
    check(rows[0]['hash'] == reference[match][0], 'profiler replay hash mismatch')
    a, b = pairs[False,], pairs[True,]
    costs = []
    for phase, label in [('startup', '启动'), ('controls', '操作'), ('trace', '播放')]:
        spans = [{r['name']: r for r in row[phase]['modules']} for row in b]
        names = set.union(*(set(span) for span in spans))
        for name in sorted(names):
            # Keep intermittent hooks distinct from the stable page modules.
            if name.startswith(('hero.', 'unit.', 'item.', 'event.')):
                continue
            entries = [s.get(name, {}) for s in spans]
            def stat(k):
                return middle(entries, lambda r: r.get(k, 0))
            costs.append([label, name, int(stat('calls')), int(stat('events')),
                          f"{stat('totalMs'):.3f}", f"{stat('selfMs'):.3f}", f"{stat('share') * 100:.2f}%"])
    return ['### 播放器分段分析', f"{match} 在 {a[0]['zoom']}× 全选下，关闭 → 开启计时。"
            '加载、交互、播放分别计时，父调用的包含时间覆盖子调用。占比的分母为该阶段所有已计时模块自身时间之和。'
            '三轮统计保留未触发的零值。各英雄和物品的调用与启停清单见逐轮诊断文件。',
            table(['比赛', '就绪毫秒', '180 次定位总毫秒', '每次定位 P95 毫秒'],
                  [[match, compare(a, b, 'readyMs'), compare(a, b, 'elapsedMs'),
                    compare(a, b, lambda r: p95(r['frames']))]]),
            table(['阶段', '模块', '次数', '事件', '包含毫秒', '自身毫秒', '自身占比'], costs)]
