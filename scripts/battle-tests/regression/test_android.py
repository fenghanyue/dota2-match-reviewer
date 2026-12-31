"""Exercise the regular API 34 report with two real workflow logs."""
import argparse
import json
from pathlib import Path
import re
from android import summary


def audit(raw, page):
    rows = summary(raw, page)
    assert len(rows) == 35
    assert sum(r['status'] == 'passed' for r in rows) == 32
    assert sum(len(r['checks']) for r in rows) > 0
    cases = [
        (raw.split('Opening the original match again after import')[0], page),
        (raw, page.split('Testing webview new 9170099995')[0]),
        (raw, page.replace('INSTRUMENTATION_CODE: -1', 'INSTRUMENTATION_CODE: 0', 1)),
        (raw, page.replace('INSTRUMENTATION_RESULT: result=PASS', 'INSTRUMENTATION_RESULT: failure', 1)),
        (raw, page.replace('Testing webview new 9165034472', 'Testing webview new 9165559999')),
        (raw, page.replace('PASS updates=', 'NO updates=')),
        (raw, re.sub('replay sha256 [0-9a-f]{64}', 'replay sha256 ' + 'a' * 64, page)),
        (raw.replace('published 9165034472', 'published 9169499873'), page),
        (raw, 'Optional archived replay unavailable\n' + page)
    ]
    for i, pair in enumerate(cases):
        try:
            summary(*pair)
        except ValueError:
            continue
        raise AssertionError(f'accepted counterexample {i}')
    print(json.dumps(dict(passed=32, legacyUnsupported=3, counterexamples=len(cases))))


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('import_log', type=Path)
    cli.add_argument('page_log', type=Path)
    options = cli.parse_args()
    audit(options.import_log.read_text(encoding='utf-8'), options.page_log.read_text(encoding='utf-8'))
