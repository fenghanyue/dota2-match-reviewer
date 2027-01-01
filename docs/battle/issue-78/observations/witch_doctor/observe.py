"""Reobserve only the raw packets absent from the hero-only attack audit."""
import argparse
from collections import Counter
import csv
from hashlib import sha256
import json
from pathlib import Path
import resource
import runpy
import subprocess
import tempfile
import time

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[4]
FIXTURES = ROOT / 'scripts/fixtures/battle'
TYPES = {'witch_doctor_death_ward': 448, 'witch_doctor_voodoo_switcheroo': 65}
CLASS = 'io.github.fenghanyue.dotareplay.WardPackets'


def digest(file):
    return sha256(file.read_bytes()).hexdigest()


def samples(archive):
    cases, types = {}, Counter()
    for group in ('samples', 'units'):
        with (FIXTURES / (group + '.csv')).open(encoding='utf8') as stream:
            for source in csv.DictReader(stream):
                mid = source['id']
                file = archive / 'shots' / (mid + '.pass')
                line, = file.read_text(encoding='utf8').splitlines()
                prefix = 'PASS ' + mid + ' '
                if not line.startswith(prefix):
                    raise ValueError('Invalid receipt for ' + mid)
                rows = json.loads(line[len(prefix):])['errors']
                if not rows:
                    continue
                ids = []
                for ms, raw, key, count, alternative in rows:
                    packet, owner, target, ability, speed, kind = map(int, raw.split('/'))
                    if (count != 0 or alternative is not None or key not in TYPES or
                            (ability, speed, kind) != (16777215, 1000, 1) or
                            min(ms, packet, owner, target) <= 0 or packet in ids):
                        raise ValueError(f'Unexpected observation {mid} {raw}')
                    types[key] += 1
                    ids.append(packet)
                cases[mid] = (source, sorted(ids), digest(file))
    if len(cases) != 24 or dict(types) != TYPES:
        raise ValueError(f'Unexpected evidence set {len(cases)} {types}')
    return cases


def memory(limit):
    if limit is not None:
        rows = Path('/sys/fs/cgroup/memory.stat').read_text().splitlines()
        used = sum(int(r.split()[1]) for r in rows if r.split()[0] in ('anon', 'shmem'))
        if used >= limit * 2**30:
            print('Pause before DEM at', round(used/2**30, 3), 'GiB', flush=True)
            raise SystemExit(3)


def check(output, ids):
    rows = [line.split('\t') for line in output.decode().splitlines()]
    if not all(len(row) == 19 for row in rows) or sorted({int(row[2]) for row in rows}) != ids:
        raise ValueError('Unexpected format or missing projectile number')
    return len(rows)


def observe(args):
    cases = samples(args.maps)
    locate = runpy.run_path(str(ROOT / 'scripts/export-battle-samples.py'))['locate']
    unpack = runpy.run_path(str(ROOT / 'scripts/collect-battle-evidence.py'))['unpack']
    classes = [args.classes / (CLASS.replace('.', '/') + tag + '.class') for tag in ('', '$Shot')]
    identity = {file.name: digest(file) for file in [HERE/'WardPackets.java', *classes]}
    args.out.mkdir(parents=True, exist_ok=True)
    attempts = 0
    for mid, (source, ids, original) in sorted(cases.items()):
        when = {'id': mid, 'dem': source['sha256'], 'shots': original, 'classes': identity, 'ids': ids}
        meta = args.out / (mid + '.json')
        result = args.out / (mid + '.tsv')
        if meta.exists():
            receipt = json.loads(meta.read_bytes())
            if (receipt['input'] != when or receipt['packets'] != digest(result) or
                    check(result.read_bytes(), ids) != receipt['rows']):
                raise ValueError(f'Cannot resume changed evidence for {mid}')
            continue
        if args.limit is not None and attempts >= args.limit:
            return
        memory(args.next_gib if attempts else args.start_gib)
        begin = time.monotonic()
        archive = locate(args.dems, source)
        print('START', mid, len(ids), flush=True)
        with tempfile.TemporaryDirectory(dir=args.out) as tmp:
            demo = unpack(archive, Path(tmp))
            proc = subprocess.run(['java', '-XX:ActiveProcessorCount=1', '-Xmx700m',
                                   '-cp', str(args.classes) + ':' + args.classpath,
                                   CLASS, str(demo), *map(str,ids)], stdout=subprocess.PIPE, check=True)
        count = check(proc.stdout, ids)
        pending = result.with_suffix('.partial')
        pending.write_bytes(proc.stdout)
        pending.replace(result)
        receipt = {'input': when, 'packets': digest(result), 'rows': count}
        pending.write_text(json.dumps(receipt, indent=2) + '\n')
        pending.replace(meta)
        attempts += 1
        rss = resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss
        print('PASS', mid, count, round(time.monotonic()-begin,3), 's', rss, 'KiB', flush=True)
    print('COMPLETE', len(cases), sum(TYPES.values()), flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ('maps','out','classes','dems'):
        parser.add_argument('--' + name, type=Path, required=True)
    parser.add_argument('--classpath', required=True)
    parser.add_argument('--start-gib', type=float, help='Optional Linux cgroup v2 check')
    parser.add_argument('--next-gib', type=float, help='Optional limit between matches')
    parser.add_argument('--limit', type=int)
    observe(parser.parse_args())
