"""Verify the saved 16 ticks, plus a new set of raw observations when supplied."""
from pathlib import Path
import argparse
import runpy


HERE = Path(__file__).resolve().parent
AUDIT = runpy.run_path(str(HERE / 'health.py'))


def verify(lines, rows):
    """Each selected pair starts alive, then exactly one endpoint reaches zero."""
    groups = {}
    for line in lines:
        key = line.split()[0]
        groups.setdefault(key, []).append(line)
    if set(groups) != {r['match'] for r in rows} or len(groups) != 6 or len(lines) != 16:
        raise ValueError('Incomplete health observations')
    counters = {'caster': 0, 'target': 0, 'hero': 0, 'creep': 0}
    for mid, group in groups.items():
        pairs = [r for r in rows if r['match'] == mid]
        AUDIT['check']('\n'.join(group), pairs)
        by_tick = {p['tick']: p for p in pairs}
        for line in group:
            fields = line.split()
            p = by_tick[fields[1]]
            previous, _, _, _, now, ms, caster, target = map(int, fields[4:])
            if now != previous + 1 or (caster == 0) == (target == 0):
                raise ValueError('Missing the actual HP transition')
            counters['caster' if caster == 0 else 'target'] += 1
            if p['slot'] == '-1':
                if target or ms != int(p['lifeEnd']):
                    raise ValueError('Wrong creep lifetime')
                counters['creep'] += 1
            else:
                if now != int(p['deathTick']) or ms >= int(p['lifeEnd']):
                    raise ValueError('Wrong death event')
                counters['hero'] += 1
    if counters != dict(caster=8, target=8, hero=12, creep=4):
        raise ValueError(counters)
    return counters


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--observations', type=Path)
    args = parser.parse_args()
    rows, _ = AUDIT['expected']()
    text = (HERE / 'entity-clocks.txt').read_text(encoding='utf-8')
    lines = text.splitlines()
    counts = verify(lines, rows)
    if args.observations:
        latest = ''.join((args.observations / (mid + '.txt')).read_text(encoding='utf-8')
                         for mid in sorted({r['match'] for r in rows}))
        if text != latest:
            raise ValueError('Changed Clarity observations')
    damaged = [lines[1:], lines + [lines[0]], [lines[0], *lines[:-1]]]
    for index in (2, 3, 4, 6, 7, 8, 9, 10, 11):
        row = lines[0].split()
        row[index] = '0' if index in (6, 7, 10, 11) and int(row[index]) > 0 else str(int(row[index]) + 1)
        damaged.append([' '.join(row), *lines[1:]])
    for data in damaged:
        try:
            verify(data, rows)
        except (ValueError, KeyError):
            continue
        raise AssertionError('An altered record passed')
    print(counts, 'rejections', len(damaged))


if __name__ == '__main__':
    main()
