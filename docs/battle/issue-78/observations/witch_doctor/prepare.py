"""Bind extra primary ward packets to a copy of the checked map-table inputs."""
import argparse
import gzip
from hashlib import sha256
import json
from pathlib import Path
import runpy
import subprocess
import sys

HERE = Path(__file__).resolve().parent
COMPARE = runpy.run_path(str(HERE.parents[1] / 'check-map-tables.py'))
ROOT = COMPARE['ROOT']
REPORT = COMPARE['REPORT']
ERROR = 'ValueError: 9166249993 projectile origin, clock or pairing mismatch'
PACKETS = 'PENDING'


def digest(data):
    return sha256(data).hexdigest()


def expect_failure(script, work, destination):
    result = subprocess.run([sys.executable, '-B', script, work, destination],
                            stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    destination.with_suffix('.log').write_bytes(result.stdout)
    if result.returncode != 1 or result.stdout.decode().splitlines()[-1:] != [ERROR]:
        raise ValueError(f'Unexpected result during original run of {script}')
    return {'source': digest(script.read_bytes()), 'error': ERROR,
            'code': result.returncode, 'log': digest(result.stdout)}


def observation(archive):
    data = gzip.decompress(archive.read_bytes())
    if digest(data) != PACKETS:
        raise ValueError('Expected the complete independent packet evidence')
    result = subprocess.check_output(['node', HERE/'archive.cjs', '--archive', archive])
    verification = json.loads(result)
    if verification['sha256'] != PACKETS or verification['rows'] != 513:
        raise ValueError('Missing ward packet evidence')
    return verification, json.loads(data)


def body(data, mid):
    tag = b'PASS ' + mid.encode() + b' '
    line, = data.splitlines()
    if not line.startswith(tag):
        raise ValueError('Wrong sample ' + mid)
    return json.loads(line[len(tag):])


def bind(piece, stats, units, first):
    mid = piece['id']
    if piece['original'].encode() != first:
        raise ValueError('Changed original pairings for ' + mid)
    if piece['replay'] != units['digest']:
        raise ValueError('Different input replay for ' + mid)
    result = piece['resolved'].encode()
    updated = body(result, mid)
    if (not stats['errors'] or len(stats['errors']) != len(piece['proofs']) or
            updated['errors'] or updated['maxTime'] > 70 or updated['maxPosition'] > 1):
        raise ValueError('Missing support or original limit exceeded for ' + mid)
    for field in ('attacks', 'connections', 'curves', 'missing', 'damage', 'resources', 'special'):
        if updated[field] != stats[field]:
            raise ValueError('Unrelated packets or events changed for ' + mid)
    for field in ('shots', 'spells'):
        if updated[field] != stats[field] + len(piece['proofs']):
            raise ValueError('Expected a single classification per packet for ' + mid)
    if (sum(updated[k] for k in ('attacks', 'spells', 'curves')) !=
            sum(units['targets'][k] for k in ('attacks', 'spells', 'ended'))):
        raise ValueError('Different number of midpoint observations for ' + mid)
    return result


def apply(work, target, archive, ledger):
    stated, entries = observation(archive)
    by_id = {piece['id']: piece for piece in entries}
    affected, changed = {}, []
    totals = {}
    for file in sorted((work/'shots').glob('*.pass')):
        mid = file.stem
        first = file.read_bytes()
        stats = body(first, mid)
        if not stats['errors']:
            continue
        label = 'shots/' + file.name
        provenance = ledger['files'][label]
        key = 'raw-test-battle-projectiles-' + mid
        run = Path(provenance['source'])
        if (key != provenance['key'] or first != (run / key / 'stdout.log').read_bytes()
                or provenance['sha256'] != digest(first)):
            raise ValueError('Unverified original result for ' + mid)
        units = body((work/'proof'/file.name).read_bytes(),mid)
        if mid not in by_id:
            raise ValueError('Unexplained issue for ' + mid)
        record = by_id.pop(mid)
        update = bind(record, stats, units, first)
        changed.append({'id':mid, 'count':len(stats['errors']), 'initial':digest(first),
                        'verified':digest(update), 'replay':record['replay']})
        affected[label] = update
        totals[mid] = digest(update)
    if by_id or len(changed) != 24 or sum(row['count'] for row in changed) != 513:
        raise ValueError('Expected 24 affected samples and all 513 raw packets')
    target.mkdir()
    for label, origin in ledger['files'].items():
        data = (work/label).read_bytes()
        dest = target/label
        dest.parent.mkdir(parents=True, exist_ok=True)
        if label in affected:
            data = affected[label]
            origin['originalSha256'] = origin['sha256']
            origin['sha256'] = digest(data)
            origin['observation'] = PACKETS
        elif digest(data) != origin['sha256']:
            raise ValueError('Changed input ' + label)
        with dest.open('xb') as output:
            output.write(data)
    ledger['wardEvidence'] = {'original':digest((work/'sources.json').read_bytes()),
                              'proof':stated, 'rechecked':totals}
    (target/'sources.json').write_text(json.dumps(ledger,ensure_ascii=False,sort_keys=True,indent=2)+'\n')
    return {'evidence':stated,'samples':changed}


def main(args):
    work, out = args.input.resolve(), args.out.resolve()
    ledger = json.loads((work/'sources.json').read_bytes())
    legacy = args.side == 'before'
    original = COMPARE['evidence'](work,legacy)
    if digest((args.baseline/REPORT).read_bytes()) != COMPARE['ORIGINAL']:
        raise ValueError('Expected 13d3fb0 baseline')
    out.mkdir(parents=True)
    scripts = {'baseline':args.baseline/REPORT, 'current':ROOT/REPORT}
    failures = {name:expect_failure(script,work,out/name) for name,script in scripts.items()}
    fixed = out/'verified'
    report = apply(work,fixed,args.archive,ledger)
    after = COMPARE['evidence'](fixed,legacy)
    for field in ('files','counts','runs','retries'):
        if original[field] != after[field]:
            raise ValueError('Changed input provenance ' + field)
    if original != COMPARE['evidence'](work,legacy):
        raise ValueError('Changed original run')
    report.update({'side':args.side,'failures':failures,'original':original['sourcesSha256'],
                   'verified':after['sourcesSha256']})
    (out/'proof.json').write_text(json.dumps(report,indent=2)+'\n')
    print('PASS',args.side,'original checks stopped as recorded. Joined',
          report['evidence']['rows'],'ward packets in',len(report['samples']),'matches.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--baseline',required=True,type=Path)
    parser.add_argument('--side',choices=['before','current'],required=True)
    parser.add_argument('--input',required=True,type=Path)
    parser.add_argument('--out',required=True,type=Path)
    parser.add_argument('--archive',type=Path,default=HERE/'proof.json.gz')
    main(parser.parse_args())
