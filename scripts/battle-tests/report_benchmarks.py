"""Recompute #78 benchmark tables from the original per-round evidence."""
import argparse
from pathlib import Path
import sys

sys.dont_write_bytecode = True
from performance import browser, desktop, imports
from performance.metrics import ROOT, check


def render(directory):
    reference = desktop.identities(directory)
    sections = ['# 五局配对性能和诊断明细',
                '各单元格从原版指向新版，括号内为（新版中位数 ÷ 原版中位数 − 1）× 100%。'
                '每局每种设置各三轮。P95 先对每轮单独排序。Android 原有导入测试的回放段采用历史下标 ⌊0.95 × (样本数 − 1)⌋，其余采用 ⌊0.95 × 样本数⌋，均从零起算。'
                '再对三轮结果取中位数。用未舍入的测量值计算，显示时四舍五入。'
                '更新频率越高越快，耗时和内存越低越好。数据与环境见[性能报告](performance.md)。']
    sections.extend(desktop.desktop(directory, reference))
    sections.extend(imports.android(directory, reference))
    sections.extend(imports.camera(directory, reference))
    sections.extend(imports.apk(directory))
    sections.extend(browser.browser(directory))
    sections.extend(browser.player(directory, reference))
    return '\n\n'.join(sections) + '\n'


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--directory', type=Path, default=ROOT / 'docs/battle/issue-78/results')
    action = parser.add_mutually_exclusive_group()
    action.add_argument('--write', action='store_true')
    action.add_argument('--check', action='store_true')
    options = parser.parse_args()
    text = render(options.directory)
    path = options.directory.parent / 'measurements.md'
    if options.write:
        path.write_text(text, encoding='utf-8')
    elif options.check:
        check(path.read_text(encoding='utf-8') == text, 'stale measurement tables')
        print('PASS paired desktop, browser, Android and profile evidence')
    else:
        print(text, end='')
