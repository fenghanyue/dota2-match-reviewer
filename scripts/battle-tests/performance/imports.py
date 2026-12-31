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
