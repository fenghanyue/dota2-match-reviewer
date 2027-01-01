"""Check raw and supplementary Io/Life Break replay evidence, including both engine digests."""
from collections import Counter
from hashlib import sha256
from pathlib import Path
import argparse
import json

ROOT = Path(__file__).resolve().parent
IDS = {
    'huskar': {'9166249949', '9167119976', '9168299909', '9168299964',
               '9168772455', '9168899930', '9169051896'},
    'wisp': {'9167749591', '9168079887', '9168299964', '9168562300',
             '9168919860', '9169789860', '9169799865'},
}
EXTRA = {'9168562300', '9168772455'}


def check(rows):
    seen = set()
    totals = Counter()
    for row in rows:
        data = row['result']
        body = json.dumps(data, ensure_ascii=False, separators=(',', ':')).encode('utf-8') + b'\n'
        if row['baseline'] != row['current'] or row['current'] != sha256(body).hexdigest():
            raise ValueError('Changed or unmatched records')
        mid = data['id']
        if mid in seen or {k for k in IDS if mid in IDS[k]} != IDS.keys() & data.keys():
            raise ValueError('Duplicate or wrong source ' + mid)
        seen.add(mid)
        if mid not in EXTRA:
            if not (data['stats'] and data['connectionsSHA256'] and data['projectilesSHA256']):
                raise ValueError('Missing raw input')
            totals['raw'] += 1
        elif 'stats' in data:
            raise ValueError('Unrecorded raw checks')
        for owner in IDS.keys() & data.keys():
            r = data[owner]
            if r['id'] != mid:
                raise ValueError('Swapped evidence')
            totals[owner + 'Checks'] += r['checks']
            totals[owner + 'Mutations'] += r['mutations']
    if seen != set.union(*IDS.values()) or totals['raw'] != 11:
        raise ValueError('Incomplete replay set')
    totals['matches'] = len(seen)
    for k, v in totals.items():
        if v <= 0:
            raise ValueError('Missing evidence ' + k)
    return dict(sorted(totals.items()))


def archive(before, current):
    for mid in sorted(set.union(*IDS.values())):
        a = (before / (mid + '.json')).read_bytes()
        b = (current / (mid + '.json')).read_bytes()
        if a != b:
            raise ValueError('Changed player observation ' + mid)
        yield dict(baseline=sha256(a).hexdigest(), current=sha256(b).hexdigest(), result=json.loads(b))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--baseline', type=Path)
    parser.add_argument('--current', type=Path)
    parser.add_argument('--save', type=Path)
    args = parser.parse_args()
    previous = ROOT / 'recorded.jsonl'
    if args.baseline and args.current:
        rows = list(archive(args.baseline, args.current))
    elif args.baseline or args.current or args.save:
        parser.error('pass both replay directories')
    else:
        rows = [json.loads(line) for line in previous.read_text().splitlines()]
    totals = check(rows)
    body = ''.join(json.dumps(row, ensure_ascii=False, separators=(',', ':')) + '\n' for row in rows)
    if args.save:
        args.save.write_text(body, encoding='utf-8')
    elif previous.read_text(encoding='utf-8') != body:
        raise ValueError('Changed exact proof')
    for invalid in (rows[:-1], rows + [rows[0]], [dict(rows[0], current='0' * 64), *rows[1:]],
                    [dict(rows[0], result=rows[1]['result']), *rows[1:]]):
        try:
            check(invalid)
        except ValueError:
            continue
        raise AssertionError('Accepted altered evidence')
    print(json.dumps(totals, sort_keys=True))


if __name__ == '__main__':
    main()
