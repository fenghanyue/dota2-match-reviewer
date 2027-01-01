"""Check that revising three legacy assertions preserved the other observations."""
import argparse
import json
import subprocess
import sys
from pathlib import Path

sys.dont_write_bytecode = True
HERE = Path(__file__).resolve().parent
REGRESSION = HERE.parents[3] / 'scripts/battle-tests/regression'
sys.path.insert(0, str(REGRESSION))
from corpus import GROUPS, load, manifest, parts_lock, receipt, require, sha, table_pairs

CHECK = 'scripts/battle-mechanics.cjs'
MECHANICS = ('84dd016a850423bdda01cd961f422899f6cd6b22c14e1f3c05525d65b293237d',
             '00a2fb44a174e06713c4e41f27f1e81f4189ea49f97469bb84dca21aa58f663b')
CUE = '9165190982'
CUE_INPUTS = ('26b1d87786d77dfbf3d773bebb169eab99502dfeb9256688d683f677cdab8feb',
              '23fb33ffc2328ff73d6ca55a56a53e32bc3f14f6f96151d7b2626418e7a0f06a')
REJECTIONS = {
    CUE: '战斗数据 phoenixCues 第 86 条 损坏，请重新解析',
    '9165935939': '9165935939 duplicate aim 356',
    '9166966955': '9166966955 duplicate aim 2761',
    '9167995867': '9167995867 snapfire_mortimer_kisses region survives its end 1348600',
}


def signatures(raw, reviewed):
    old, new = (parts_lock(folder, True) for folder in (raw, reviewed))
    a, b = (load(folder / 'sources.lock') for folder in (raw, reviewed))
    require(a['node'] == b['node'], 'different Node runtimes')
    require((a['files'][CHECK], b['files'][CHECK]) == MECHANICS, 'unexpected check revision')
    require(a['files'] | {CHECK: MECHANICS[1]} == b['files'], 'another source changed')
    return old, new


def rejections(folder, matches, source):
    found = {}
    for file in sorted(folder.glob('*.ndjson')):
        for line in file.read_text(encoding='utf-8').splitlines():
            r = json.loads(line)
            if r['status'] != 'failed':
                continue
            key = r['id']
            require(key in matches and key in REJECTIONS, f'unexpected failure {key}')
            require(r['source'] == source and r['group'] == folder.name, f'wrong test for {key}')
            require(REJECTIONS[key] in r['error'], f'different failure {key}')
            found[key] = found.get(key, 0) + 1
    require(set(found) == set(matches) & REJECTIONS.keys(), 'missing original rejection')
    return found


def compare(pairs):
    command = ['node', str(REGRESSION / 'checkpoints.cjs')]
    out = subprocess.run(command, input=json.dumps(pairs), text=True, stdout=subprocess.PIPE, check=True)
    result = json.loads(out.stdout)
    require([p['id'] for p in pairs] == [r['id'] for r in result['matches']], 'missing comparisons')
    require(all(not r['differences'] for r in result['matches']), 'checkpoint changed')
    return result


def collect(work):
    entries = manifest()
    pairs, tables, rejected, reviewed_only = [], [], {}, []
    locks = set()
    for group in GROUPS:
        ids = sorted(k for k, v in entries.items() if v[0] == group)
        raw = work / 'measure-before-parts' / group
        review = work / 'measure-before-control-parts' / group
        old, new = signatures(raw, review)
        locks.add((old, new))
        failures = rejections(raw, ids, old)
        rejected.update(failures)
        require({p.stem for p in raw.glob('*.json')} == set(ids) - failures.keys(), group)
        require({p.stem for p in review.glob('*.json')} == set(ids), 'incomplete review ' + group)
        for key in ids:
            name = key + '.json'
            digest = sha(work / 'before-control' / name)
            baseline = sha(work / 'before' / name)
            require((baseline, digest) == CUE_INPUTS if key == CUE else baseline == digest,
                    f'input changed {key}')
            latest = receipt(review, new, group, key, digest)
            if key in failures and key != CUE:
                reviewed_only.append(dict(id=key, times=latest['times'], export=digest,
                                          checksum=load(review / name)['checksum']))
                continue
            prior = raw
            if key == CUE:
                prior = work / 'measure-before-repaired-original-parts' / group
                require(parts_lock(prior, True) == old, 'unexpected cue control scripts')
            first = receipt(prior, old, group, key, digest)
            require(first['times'] == latest['times'], f'vision moments differ {key}')
            pairs.append(dict(id=key, group=group, hash=digest,
                              left=dict(path=str(prior), source=old),
                              right=dict(path=str(review), source=new)))
        if group in ('samples', 'units'):
            label = 'before-samples' if group == 'samples' else 'before-control-units'
            current = work / ('measure-' + label)
            for row in table_pairs(group, work / (current.name + '-13d3fb0'), current):
                require(row[-1], f'changed old report {row[:2]}')
                tables.append(dict(group=group, table=row[1], bytes=row[2], sha256=row[4]))
    require(len(locks) == 1, 'different checks across groups')
    require(set(rejected) == REJECTIONS.keys(), 'unaccounted original rejection')
    result = compare(pairs)
    result.update(rawSource=old, reviewedSource=new, mechanics=MECHANICS, cueInputs=CUE_INPUTS,
                  rejected=REJECTIONS,
                  reviewedOnly=reviewed_only, equalTables=tables)
    return result


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('work', type=Path)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    result = collect(args.work)
    target = HERE.parent / 'results/reference.json'
    if args.check:
        require(load(target) == json.loads(json.dumps(result)), 'archived reference evidence changed')
    else:
        target.write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(len(result['matches']), 'checkpoint comparisons,', len(result['equalTables']), 'identical tables')
