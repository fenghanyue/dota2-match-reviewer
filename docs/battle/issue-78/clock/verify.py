"""Verify the full innate ledger and reproduce any archived clock mismatch."""
import argparse
from decimal import Decimal, ROUND_HALF_UP
from hashlib import sha256
import json
from pathlib import Path
import sys

sys.dont_write_bytecode = True
from observe import AUDIT, BEFORE, ORIGINAL, SAMPLES, audit_digest, git, measurements


def ledger(content):
    columns, *lines = content.decode().splitlines()
    rows = [line.split('\t') for line in lines]
    indexed = {tuple(row[:2]): row for row in rows}
    if (columns.split('\t') != AUDIT['HEADER'] or len(rows) != len(indexed)
            or rows != sorted(rows)
            or any(len(row) != len(AUDIT['HEADER']) for row in rows)
            or {row[0] for row in rows} != set(AUDIT['SAMPLES'])):
        raise ValueError('Incomplete innate report')
    return indexed


def per_match(content):
    """Preserve delimiters, empty trailing fields and each row's terminating LF."""
    rows = content.splitlines(keepends=True)[1:]
    reports = []
    for match in AUDIT['SAMPLES']:
        selected = [r for r in rows if r.startswith((match + '\t').encode())]
        if not selected or any(not r.endswith(b'\n') or b'\r' in r for r in selected):
            raise ValueError('Incomplete raw rows for ' + match)
        reports.append({'id': match, 'demSHA256': SAMPLES[match]['sha256'], 'rows': len(selected),
                        'rawSHA256': sha256(b''.join(selected)).hexdigest()})
    if sum(r['rows'] for r in reports) != len(rows):
        raise ValueError('Unregistered raw rows')
    return reports


def elapsed(values):
    tick, start, paused = (int(values[i]) for i in (2, 3, 4))
    return int((Decimal(tick - start - paused) * Decimal(values[8])).quantize(
        Decimal('1'), rounding=ROUND_HALF_UP))


def observations(match, expected, recorded):
    lines, proof = recorded
    sample = ['\t'.join(row) for (mid, _), row in expected.items() if mid == match]
    if sorted(sample) != sorted(lines):
        raise ValueError('Inconsistent original observations for ' + match)
    evidence = []
    for line in proof:
        row = line.split('\t')
        if row[0] != 'EVIDENCE' or len(row) != 9:
            raise ValueError('Unexpected evidence')
        _, event, tick, start, paused, total, ms, first, size = row
        if event not in ('pause', 'resume'):
            if int(first) != int(ms) or elapsed(row) != int(ms) or expected[match, event][12] != first:
                raise ValueError('Clock does not explain observed change')
        evidence.append({'event': event, 'tick': int(tick), 'startTick': int(start),
                         'pausedTicks': int(paused), 'serverPausedTicks': int(total),
                         'ms': int(ms), 'firstChange': int(first), 'tickMs': size})
    if not evidence or evidence[0]['tick'] != evidence[0]['startTick'] or evidence[0]['ms'] != 0:
        raise ValueError('Missing opening clock')
    if any(a['tick'] > b['tick'] for a, b in zip(evidence, evidence[1:])):
        raise ValueError('Out-of-order clock evidence')
    return evidence


def same_clock(earlier, later):
    raw = ['event', 'tick', 'startTick', 'serverPausedTicks', 'tickMs']
    if len(earlier) != len(later):
        raise ValueError('Missing pause transition')
    for a, b in zip(earlier, later):
        if any(a[name] != b[name] for name in raw):
            raise ValueError('Different raw clocks')
    baseline = later[0]['serverPausedTicks']
    if baseline < 0:
        raise ValueError('Missing initial pause count')
    for record in later:
        if record['event'] == 'pause':
            continue
        if baseline + record['pausedTicks'] != record['serverPausedTicks']:
            raise ValueError('Missing or inconsistent cumulative pause count')


def compare(before_bytes, current_bytes, observe):
    archived_bytes = git('show', ORIGINAL + ':docs/battle/7.42/innates.tsv')
    if before_bytes != current_bytes:
        raise ValueError('Refactor changed the pre-refactor ledger')
    archived, before = ledger(archived_bytes), ledger(before_bytes)
    if set(archived) != set(before):
        raise ValueError('Different observations')
    changed = {}
    for (match, key), a in archived.items():
        b = before[match, key]
        if a == b:
            continue
        if [i for i in range(len(a)) if a[i] != b[i]] != [12]:
            raise ValueError('Unexpected field difference')
        changed.setdefault(match, []).append(key)
    proofs = {}
    for mid, keys in changed.items():
        records = observe(mid, keys)
        earlier = observations(mid, archived, records[ORIGINAL])
        later = observations(mid, before, records[BEFORE])
        same_clock(earlier, later)
        observed = [r['event'] for r in later if r['event'] not in ('resume', 'pause')]
        if sorted(observed) != sorted(keys):
            raise ValueError('Missing or duplicate skill evidence')
        proofs[mid] = {'dem': SAMPLES[mid]['sha256'], 'archived': earlier, 'before': later}
    return {
        'archive': ORIGINAL, 'before': BEFORE, 'auditSha256': audit_digest(),
        'archiveSha256': sha256(archived_bytes).hexdigest(),
        'beforeSha256': sha256(before_bytes).hexdigest(), 'currentSha256': sha256(current_bytes).hexdigest(),
        'matches': len(AUDIT['SAMPLES']), 'rows': len(before), 'keys': len({k[1] for k in before}),
        'differentArchiveRows': sum(map(len, changed.values())), 'proofs': proofs,
        'beforeSamples': per_match(before_bytes), 'currentSamples': per_match(current_bytes)
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for key in ('before', 'current', 'dems'):
        parser.add_argument('--' + key, required=True, type=Path)
    args = parser.parse_args()
    result = compare(args.before.read_bytes(), args.current.read_bytes(),
                     lambda match, keys: measurements(match, keys, args.dems))
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
