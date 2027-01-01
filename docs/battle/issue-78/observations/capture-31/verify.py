"""Compare the two checkouts' real #31 captures, including every listed frame."""
import argparse
from collections import Counter
import hashlib
import json
from pathlib import Path
import re

HERE = Path(__file__).resolve().parent
SCRIPT = 'scripts/capture-battle-31.cjs'
ERROR = "ReferenceError: Cannot access 'checks' before initialization"
PREFIX = 'page-capture-battle-31-'
CLASSES = ('clinkz', 'dark_seer')
COLUMNS = {'id', 't', 'stem', 'checks', 'centre', 'keys', 'marks', 'ui', 'side'}


def require(ok, label):
    if not ok:
        raise ValueError(label)


def load(f):
    return json.loads(f.read_bytes())


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


def resolve_job(folder, key):
    result = folder / key
    if result.is_dir():
        return result
    candidates = list((folder / 'trial/parts').glob('*/' + key))
    require(len(candidates) == 1, key)
    return candidates[0]


def inspect(folder):
    jobs = [j for j in load(folder / 'plan.json')['jobs'] if j['script'] == SCRIPT]
    require(len(jobs) == len({j['key'] for j in jobs}) == 10, 'capture task count')
    return {j['key']: j['ids'] for j in jobs}


def pair(old, new):
    jobs = inspect(old)
    old_web = load(old / 'trial/sources.json')['web']
    new_web = load(new / 'trial/sources.json')['web']
    art = {k: v for k, v in old_web.items() if k.startswith('assets/')}
    require(art and art == {k: v for k, v in new_web.items() if k.startswith('assets/')}, 'artwork')
    require(jobs == inspect(new), 'match coverage')
    result = []
    for key, ids in jobs.items():
        hero = key.removeprefix(PREFIX)
        sides = [resolve_job(folder, key) for folder in (old, new)]
        files = [side / (hero + '.json') for side in sides]
        require(all(f.exists() for f in files), key + ' incomplete')
        rows = load(files[0])
        require(files[0].read_bytes() == files[1].read_bytes(), key + ' observation data')
        require(all(set(r) == COLUMNS for r in rows), key + ' missing fields')
        require(sorted(set(r['id'] for r in rows)) == sorted(ids), key + ' wrong matches')
        images = [r['stem'] + '.jpg' for r in rows]
        require(len(set(images)) == len(images), key + ' duplicate screenshot')
        controls = sum(r['checks'] is not None for r in rows)
        for side in sides:
            require(sorted(f.name for f in side.glob('*.jpg')) == sorted(images), key + ' screenshot list')
            line = f'PASS {len(rows)} screenshots, {controls} control sequences'
            require((side / 'stdout.log').read_text().splitlines()[-1] == line, key + ' exit')
            require((side / 'stderr.log').stat().st_size == 0, key + ' stderr')
        frames = []
        for r, name in zip(rows, images):
            a, b = [digest((d / name).read_bytes()) for d in sides]
            frames.append(dict(id=r['id'], t=r['t'], name=name, controls=r['checks'] is not None,
                               before=a, current=b))
        result.append(dict(owner=hero, observations=digest(files[0].read_bytes()), frames=frames))
    return result


def verify(rows):
    require(len(rows) == len({r['owner'] for r in rows}) == 10, 'owners')
    require(sum(len(r['frames']) for r in rows) == 253, 'frames')
    require(sum(f['controls'] for r in rows for f in r['frames']) == 51, 'control sequences')
    shots = Counter()
    for row in rows:
        check_digest(row['observations'])
        for f in row['frames']:
            key = row['owner'] + '/' + f['name']
            require(isinstance(f['controls'], bool), key)
            require(f['t'] >= 0 and re.fullmatch(r'[0-9]{10}', f['id']), key)
            check_digest(f['before'])
            check_digest(f['current'])
            require(f['before'] == f['current'], key + ' JPEG bytes')
            shots[key] += 1
    require(len(shots) == 253, 'unique captures')


def check_digest(value):
    require(re.fullmatch('[a-f0-9]{64}', value), 'invalid SHA-256')


def first(before, failed, pilot):
    info = load(failed / 'trial/context.json')
    manifest = load(failed / 'trial/sources.json')
    old_map = load(before / 'trial/sources.json')['web']['assets/map.jpg']
    require(old_map == manifest['web']['assets/map.jpg'], 'map inputs')
    original = manifest['scripts']['capture-battle-31.cjs']
    candidate = (pilot / SCRIPT).read_bytes()
    restored = candidate.replace(b'verificationOrder', b'checks')
    require(digest(restored) == original and restored != candidate, 'capture runner change')
    report = dict(sources=info['identity']['sources'], original=original, candidate=digest(candidate),
                  map=old_map, alternativeMap=digest((pilot / 'web/assets/map.jpg').read_bytes()), failures=[])
    for hero in CLASSES:
        key = PREFIX + hero
        original = resolve_job(before, key)
        bad = resolve_job(failed, key)
        case = next(json.loads(r) for r in (bad.parent / 'results.ndjson').read_text().splitlines()
                    if json.loads(r)['key'] == key)
        require(case['status'] == 'failed' and case['code'] == 1 and not case.get('signal'), key)
        stderr = (bad / 'stderr.log').read_text().strip().splitlines()
        require(stderr[0] == ERROR and stderr[1].endswith(SCRIPT + ':87:23'), key + ' error')
        rows = load(original / (hero + '.json'))
        pic = rows[0]['stem'] + '.jpg'
        require([p.name for p in bad.glob('*.jpg')] == [pic], key + ' failure position')
        require((original / pic).read_bytes() == (bad / pic).read_bytes(), key + ' initial image')
        temporary = pilot / 'screens' / hero
        complete = (original / (hero + '.json')).read_bytes()
        require(complete == (temporary / (hero + '.json')).read_bytes(), key + ' pilot')
        report['failures'].append(dict(owner=hero, ids=case['ids'], status=case['status'], code=case['code'],
            error=stderr[0], location=SCRIPT + ':87:23', seconds=case['seconds'], cpuSeconds=case['cpu']['seconds'],
            name=pic, originalAndFailed=digest((bad / pic).read_bytes()), alternativeMap=digest((temporary / pic).read_bytes()),
            pilotRows=len(rows), pilotControls=sum(r['checks'] is not None for r in rows),
            pilotAndOriginalObservations=digest(complete)))
    return report


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--pair', nargs=2, type=Path, metavar=('BASE', 'CURRENT'))
    cli.add_argument('--first', nargs=3, type=Path, metavar=('BASE', 'INTERRUPTED', 'PILOT'))
    cli.add_argument('--write', action='store_true')
    opts = cli.parse_args()
    target = HERE / 'first.json'
    if opts.first:
        evidence = first(*opts.first)
        if opts.write:
            with target.open('x') as f:
                json.dump(evidence, f, indent=2)
                f.write('\n')
        require(evidence == load(target), 'first observations')
    history = load(target)
    for key in ('sources', 'original', 'candidate', 'map', 'alternativeMap'):
        check_digest(history[key])
    require(history['map'] != history['alternativeMap'], 'experimental map')
    require([f['owner'] for f in history['failures']] == list(CLASSES), 'missing original errors')
    for f in history['failures']:
        require((f['status'], f['code'], f['error']) == ('failed', 1, ERROR), 'missing original error')
        require(f['location'] == SCRIPT + ':87:23', 'unexpected failure')
        for k in ('originalAndFailed', 'alternativeMap', 'pilotAndOriginalObservations'):
            check_digest(f[k])
    if opts.first and not opts.pair:
        return
    path = HERE / 'paired.json'
    if opts.pair:
        receipts = pair(*opts.pair)
        verify(receipts)
        if opts.write:
            with path.open('x') as f:
                json.dump(receipts, f, indent=2)
                f.write('\n')
        require(receipts == load(path), 'fresh captures')
    rows = load(path)
    verify(rows)
    for observed in history['failures']:
        same = next(r for r in rows if r['owner'] == observed['owner'])
        require(observed['pilotAndOriginalObservations'] == same['observations'], 'initial observations')
        require(observed['originalAndFailed'] == same['frames'][0]['before'], 'first frame')
    print('PASS 10 independent capture commands, 253 frames, 51 control sequences')


if __name__ == '__main__':
    main()
