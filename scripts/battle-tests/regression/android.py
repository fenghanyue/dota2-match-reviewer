"""Read the two ordinary API 34 job logs independently from the paired timings."""
import argparse
import hashlib
import json
from pathlib import Path
import re

ENTRY = re.compile(r'Testing (import|webview) (old|new) (\d{10})$')
SKIP = re.compile(r"v0\.6\.6 raw import unsupported for dota_v\d+|Old JSON exceeds Android's 64 MiB import limit")
RESULT = re.compile(r'INSTRUMENTATION_RESULT: result=PASS sample peak PSS (\d+) KiB$')


def check(ok, reason):
    if not ok:
        raise ValueError(reason)


def read(log, mode):
    rows, current = [], None
    for line in log.splitlines():
        if 'Optional archived replay' in line:
            raise ValueError('incomplete sample group: ' + line)
        match = ENTRY.search(line)
        if match or 'Opening the original match again after import' in line:
            check(current is None, 'unfinished previous command')
            if match:
                check(match[1] == mode, 'wrong job log')
                variant, game = match[2], match[3]
            else:
                check(mode == 'import', 'reopen in wrong job')
                variant, game = 'stored', '9165034472'
            current = dict(mode=mode, variant=variant, id=game, checks=[])
            continue
        if not current:
            continue  # adb prints the last log records a second time after each job.
        if skip := SKIP.search(line):
            check(variant == 'old', 'unsupported current input')
            current.update(status='unsupported', reason=skip[0])
        elif hit := re.search(r'I ReplayTest: \d+ms (.+) pss=\d+KiB$', line):
            text = hit[1]
            if text.startswith('validate '):
                current['bytes'] = int(text.split()[-1])
            elif text.startswith('replay sha256 '):
                current['sha256'] = text.split()[-1]
            elif text.startswith('published '):
                check(text.split()[-1] == game, 'published wrong match')
                current['published'] = True
            elif text.startswith('"PASS '):
                current['checks'].append(json.loads(text))
            continue
        elif 'INSTRUMENTATION_RESULT:' in line:
            result = RESULT.search(line)
            check(result and int(result[1]) > 0, 'instrumentation failure: ' + line)
            current['peakSampleKiB'] = int(result[1])
            continue
        elif 'INSTRUMENTATION_CODE:' in line:
            check(line.endswith('INSTRUMENTATION_CODE: -1') and current.get('peakSampleKiB'), 'bad exit')
            if variant != 'stored':
                check(current.get('published') and current.get('bytes', 0) > 0 and
                      re.fullmatch('[0-9a-f]{64}', current.get('sha256', '')), 'missing digest ' + game)
            if mode == 'webview' or variant == 'stored':
                check(any(s.startswith('PASS updates=') for s in current['checks']), 'no playback ' + game)
            current['status'] = 'passed'
        else:
            continue
        rows.append(current)
        current = None
    check(current is None, 'truncated job')
    return rows


def summary(import_log, page_log, replays=None):
    rows = read(import_log, 'import') + read(page_log, 'webview')
    keys = [(r['mode'], r['variant'], r['id']) for r in rows]
    check(len(set(keys)) == len(keys), 'duplicate case')
    # Derive the exact expected set from the same version of the CI script.
    script = (Path(__file__).resolve().parents[3] / 'android/ci/test_webview.sh').read_text()
    extra = script.split('# Use one list', 1)[0]
    for mode in ('import', 'webview'):
        selection = extra if mode == 'webview' else extra.split('if [[ $mode == webview', 1)[0]
        ids = set(re.findall(r'(?m)^\s*extra \d+ (\d{10})_', selection)) | {'9165034472'}
        check(len(ids) == (5 if mode == 'import' else 23), 'unexpected CI sample inventory')
        actual = {k[2] for k in keys if k[:2] == (mode, 'new')}
        check(ids == actual, 'missing or extra cases ' + str(ids ^ actual))
        legacy = {k[2] for k in keys if k[:2] == (mode, 'old')}
        check(legacy == {'9165034472', '9168079939', '9169499873'}, 'legacy inputs changed')
    check(('import','stored','9165034472') in keys, 'missing reopen')
    unsupported = {(r['mode'], r['id']) for r in rows if r['status'] == 'unsupported'}
    check(unsupported == {('import','9168079939'), ('import','9169499873'), ('webview','9169499873')},
          'legacy compatibility changed')
    seen = {}
    for row in rows:
        if row['variant'] != 'new':
            continue
        game = row['id']
        identity = row['sha256'], row['bytes']
        check(identity == seen.setdefault(game, identity), 'native/file disagreement ' + game)
        if replays:
            replay = replays / (game + '.json')
            with replay.open('rb') as stream:
                check(identity == (hashlib.file_digest(stream,'sha256').hexdigest(), replay.stat().st_size),
                      'local desktop disagreement ' + game)
    return rows


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('import_log', type=Path)
    cli.add_argument('page_log', type=Path)
    cli.add_argument('replays', type=Path, help='directory of local compact exports')
    args = cli.parse_args()
    for row in summary(args.import_log.read_text(encoding='utf-8'),
                       args.page_log.read_text(encoding='utf-8'), args.replays):
        print(json.dumps(row, ensure_ascii=False, separators=(',', ':')))
