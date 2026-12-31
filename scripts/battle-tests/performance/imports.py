"""Verify Android import, signed and unsigned APK bytes and WebView timing."""
from .metrics import IDS, VERSIONS, check, compare, groups, middle, number, read, table, unique


def android(output, reference):
    variants = ('old', 'new')
    pairs = groups(read(output / 'android-paired.jsonl'), id=IDS, variant=variants)
    load, play, detail = [], [], []
    for match in IDS:
        a, b = (pairs[match, v] for v in variants)
        for row in a + b:
            key = (match, row['variant'], row['round'])
            check((row['sha256'], row['replayBytes']) == reference[match], f'desktop mismatch {key}')
            check(number(row['importMs']) == row['publishedMs'] - row['startMs'], f'import {key}')
            for field in ('importPeakSamplePssKiB', 'pagePeakSamplePssKiB', 'readyMs', 'apkBytes'):
                number(row[field])
            for span in [row] + ([row['zoom8All']] if 'zoom8All' in row else []):
                check(number(span['frameP95Ms']) >= number(span['frameMedianMs']), f'playback {key}')
                for field in ('updates', 'updatesPerSecond', 'playbackPssKiB'):
                    number(span[field])
        load.append([match, compare(a, b, 'importMs', 1000), compare(a, b, 'importPeakSamplePssKiB', 1024),
                     compare(a, b, 'readyMs', digits=0), compare(a, b, 'pagePeakSamplePssKiB', 1024)])
        def playback(label, x, y):
            return [label, compare(x, y, 'updatesPerSecond'), compare(x, y, 'frameP95Ms'),
                    compare(x, y, 'playbackPssKiB', 1024)]
        play.append(playback(match, a, b))
        if unique(['zoom8All' in row for row in a + b], 'WebView scope ' + match):
            play.append(playback(match + ' 8× 全选', *[[x['zoom8All'] for x in part] for part in (a, b)]))
        detail.append([match, int(middle(a, 'apkBytes')), int(middle(b, 'apkBytes'))])
    return ['## Android 14 导入与 WebView', table(
        ['比赛', '导入秒', '导入采样峰值 MiB', '页面就绪毫秒', '页面采样峰值 MiB'], load),
        '两段进程的内存分别取测试点的比例分摊内存（PSS）最大值。播放表记录该段结束时的 PSS。'
        '导入从开始读取原始文件计至发布成功。每局两版在同一台模拟器上交替安装，第二轮交换顺序。',
        table(['比赛', '播放更新/秒', '每次更新 P95 毫秒', '播放 PSS MiB'], play),
        '测试签名 APK 字节数按各局的三次安装记录计算。', table(['比赛', '原版', '新版'], detail)]


def apk(output):
    records = groups(read(output / 'apk-paired.jsonl'), build=VERSIONS)
    a, b = (records[v,] for v in VERSIONS)
    components = [('dex', 'Android 字节码'), ('page', '脚本、页面、样式'), ('data', '其余离线资源'),
                  ('native', '原生库'), ('resources', '应用资源'), ('zip', 'ZIP 结构及其余开销')]
    for row in a + b:
        number(row['bytes'])
        if 'dex' in row:
            check(sum(row[k] for k, _ in components) == row['bytes'], 'APK sizes do not add up')
    rows = [[name, f"{a[-1][k]:,}", f"{b[-1][k]:,}", f"{b[-1][k] - a[-1][k]:+,}"] for k, name in components]
    totals = [int(middle(part, 'bytes')) for part in (a, b)]
    rows.append(['三轮中位数', *(f'{n:,}' for n in totals), f'{totals[1] - totals[0]:+,}'])
    return ['## 本地未签名 APK', '总大小对照为 ' + compare(a, b, 'bytes', digits=0) +
            ' 字节。组件使用两端第三次构建的压缩后大小。原版首两次仅记录总字节数。',
            table(['部分', '原版字节', '新版字节', '增减字节'], rows)]


def camera(output, reference):
    """Summarize an independent batch of fresh WebView camera sweeps."""
    import runpy
    import sys
    from .metrics import ROOT, p95
    directory = ROOT / 'android/ci'
    sys.path.insert(0, str(directory))
    try:
        reader = runpy.run_path(str(directory / 'read_camera.py'))
    finally:
        sys.path.pop(0)
    rows = read(output / 'android-camera.jsonl.gz')
    reader['validate'](rows)
    windows = {r['id']: (r['base'], *r['focus']) for r in read(output / 'web-baseline.jsonl.gz')}
    for row in rows:
        config = row['config']
        match = row['id']
        check(match == config['id'] and row['sha256'] == reference[match][0], f'camera input {match}')
        check((config['at'], config['x'], config['y']) == windows[match], f'camera position {match}')
        row.update(scale=config['scale'], selected=config['all'])
    variants = ('old', 'new')
    pairs = groups(rows, id=IDS, scale=reader['SCALES'], selected=(False, True), variant=variants)
    frames, apps, renders = [], [], []
    for match in IDS:
        for scale in reader['SCALES']:
            for selected in (False, True):
                old, new = (pairs[match, scale, selected, v] for v in variants)
                def updates(r):
                    return len(r['costs']) * 1000 / r['elapsedMs']
                frames.append([match, str(scale) + '×', '全选' if selected else '默认',
                               compare(old, new, updates), compare(old, new, lambda r: p95(r['costs'])),
                               compare(old, new, lambda r: p95(r['drag'])) if selected else '—',
                               compare(old, new, lambda r: p95(r['jumps'])) if selected else '—'])
                if selected:
                    for key, dest in [('appKiB', apps), ('rendererKiB', renders)]:
                        dest.append([match, str(scale) + '×', *[
                            compare(old, new, lambda r: r['pss'][i][key], 1024, 1) for i in range(3)]])
    labels = ['比赛', '镜头', '播放后 MiB', '拖动 100 次后 MiB', '再跳转 100 次后 MiB']
    return ['### Android 14 多档镜头与连续拖动',
            '同一模拟器上轮换镜头档位，先默认再全选，每段播放六秒。全选时通过正式进度条做 100 次连续往返输入、'
            '100 次跨时段输入，每次都核对实际落点。每组后回到同一团战位置。下表的拖动和跳转计入进度条处理与布局。',
            table(['比赛', '镜头', '筛选', '播放更新/秒', '更新 P95 毫秒', '拖动 P95 毫秒', '跳转 P95 毫秒'], frames),
            '应用进程的 PSS 由 Debug.getPss 采样。', table(labels, apps),
            '独立 WebView 渲染进程的 PSS 取自 dumpsys meminfo。每轮检查渲染进程身份。'
            '两个进程分开报告，各轮保持系统正常内存回收。', table(labels, renders)]
