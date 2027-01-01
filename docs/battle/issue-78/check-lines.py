"""Recreate both physical line-count tables in architecture.md from Git objects."""
import argparse
import re
import subprocess
from collections import defaultdict
from pathlib import Path

DOC = Path(__file__).resolve().with_name('architecture.md')
ROOT = DOC.parents[3]
BASE = '13d3fb0411a32e19add21643a75953ef4d528b49'
SUFFIXES = ['java', 'js', 'css', 'cjs', 'py', 'sh']
MOBILE = 'android/src/io/github/fenghanyue/dotareplay/'


def git(*args):
    return subprocess.check_output(['git', '-c', 'core.quotePath=false', *args], cwd=ROOT).decode()


def inventory(revision):
    raw = git('grep', '--threads=2', '-I', '--no-color', '-c', '^', revision,
              '--', *['*.' + s for s in SUFFIXES])
    entries = {}
    for line in raw.splitlines():
        key, n = line.removeprefix(revision + ':').rsplit(':', 1)
        if key in entries or key.startswith(revision + ':'):
            raise ValueError(f'duplicate or invalid source {key}')
        entries[key] = int(n)
    return entries


def counts(entries):
    groups = defaultdict(lambda: [0, 0])
    for key, lines in entries.items():
        group = '/'.join(key.split('/')[:2]) if key.startswith('battle/') else key.split('/')[0]
        for category in [group, '合计']:
            groups[category][0] += 1
            groups[category][1] += lines
    return groups


def render(text, revision):
    old, new = inventory(BASE), inventory(revision)
    start = text.index('| 入口 | 13d3fb0')
    end = text.index('\n\n', start)
    headings = text[start:end].splitlines()[:2]
    rows = []
    for line in text[start:end].splitlines()[2:]:
        _, label, _, previous, detail, _ = (s.strip() for s in line.split('|'))
        key = label if '/' in label else MOBILE + label
        if key not in new and previous != '构建产物':
            raise ValueError(f'missing source: {key}')
        size = f'{new[key]:,}' if key in new else previous
        rows.append(f'| {label} | {old[key]:,} | {size} | {detail} |')
    text = text[:start] + '\n'.join(headings + rows) + text[end:]
    before, after = counts(old), counts(new)
    rows = []
    for key in sorted((before.keys() | after.keys()) - {'合计'}) + ['合计']:
        values = ' | '.join(f'{v:,}' for v in before[key] + after[key])
        rows.append(f'| {key} | {values} |')
    start = text.index('| android |', text.index('| 范围 | 原文件数'))
    end = text.index('\n\n', start)
    text = text[:start] + '\n'.join(rows) + text[end:]
    return re.sub(r'下表以 `[a-f0-9]+` 为测量点', f'下表以 `{revision[:12]}` 为测量点', text, count=1)


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--revision', help='override the documented snapshot, for example HEAD')
    cli.add_argument('--write', action='store_true', help='refresh the two tables')
    args = cli.parse_args()
    old = DOC.read_text(encoding='utf-8')
    ref = args.revision or re.search(r'下表以 `([a-f0-9]+)` 为测量点', old).group(1)
    revision = git('rev-parse', '--verify', '--end-of-options', ref + '^{commit}').strip()
    output = render(old, revision)
    if args.write:
        DOC.write_text(output, encoding='utf-8')
    elif old != output:
        raise SystemExit('Source line counts differ from the selected Git revision')
    print('Verified both source tables at', revision)


if __name__ == '__main__':
    main()
