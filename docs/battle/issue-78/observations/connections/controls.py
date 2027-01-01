"""Check all 29 recorded connection jobs and the separate replay observations."""
from argparse import ArgumentParser
from hashlib import sha256
import json
from pathlib import Path
import re

HERE = Path(__file__).resolve().parent
TABLE = HERE / 'controls.tsv'
SCRIPT = 'scripts/test-battle-connections.cjs'


def load(folder):
    plan = json.loads((folder / 'plan.json').read_bytes())
    expected = {job['key']: job for job in plan['jobs'] if job['script'] == SCRIPT}
    rows = {}
    for line in (folder / 'results.ndjson').read_bytes().splitlines():
        row = json.loads(line)
        key = row['key']
        if key not in expected:
            continue
        job = expected[key]
        if key in rows or job['ids'] != row['ids'] or row['stage'] != 'raw':
            raise ValueError(f'Mismatched job {key}')
        mid, = row['ids']
        if key != f'raw-test-battle-connections-{mid}':
            raise ValueError(f'Unexpected job {key}')
        stdout = (folder / key / 'stdout.log').read_bytes()
        stderr = (folder / key / 'stderr.log').read_bytes()
        if row['status'] == 'passed':
            if row['code'] != 0 or not stdout.startswith(f'PASS {mid} '.encode()):
                raise ValueError(f'Invalid passing result for {mid}')
            json.loads(stdout.split(b' ', 2)[2])
        elif row['status'] != 'failed' or row['code'] != 1 or stdout or not stderr:
            raise ValueError(f'Incomplete error for {mid}')
        script = Path(plan['options']['root']) / SCRIPT
        if Path(row['command'][2]) != script:
            raise ValueError(f'Unexpected invocation for {mid}')
        # The raw unmodified hash stays in the full map-table evidence.
        rows[key] = (row['status'], stdout, stderr.replace(str(script).encode(), SCRIPT.encode()))
    if expected.keys() != rows.keys() or len(rows) != 29:
        raise ValueError('Missing connection evidence')
    return expected, rows


def compare(before, control, current=None):
    jobs, first = load(before)
    repeated, result = load(control)
    if jobs != repeated:
        raise ValueError('Different inputs or commands in the repeated suite')
    if current:
        final_jobs, final = load(current)
        if jobs != final_jobs or any(final[k][:2] != result[k][:2] for k in jobs):
            raise ValueError('The full suite and isolated checks disagree')
    independent = {json.loads(line)['result']['id'] for line in (HERE / 'recorded.jsonl').read_bytes().splitlines()}
    table = [('match', 'first', 'assertion', 'initialStdoutSHA256', 'initialStackSHA256', 'repeat', 'repeatStdoutSHA256')]
    failures = 0
    for key in sorted(jobs):
        mid, = jobs[key]['ids']
        status, stdout, stderr = first[key]
        success, accepted, _ = result[key]
        assertion = '-'
        if success != 'passed':
            raise ValueError(f'Failed repeated check for {mid}')
        if status == 'passed':
            if stdout != accepted:
                raise ValueError(f'Changed successful result for {mid}')
        else:
            message, = re.findall(r'^AssertionError \[ERR_ASSERTION\]: (.+)$', stderr.decode(), flags=re.M)
            if not message.startswith(mid + ' ') or mid not in independent:
                raise ValueError(f'Missing independent observation for {mid}')
            assertion = message[len(mid)+1:]
            failures += 1
        table.append((mid, status, assertion, sha256(stdout).hexdigest(), sha256(stderr).hexdigest(),
                      success, sha256(accepted).hexdigest()))
    if failures != 11:
        raise ValueError('Expected 11 original failures and 18 unchanged passes')
    return ''.join('\t'.join(row) + '\n' for row in table).encode()


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--before', type=Path, required=True)
    parser.add_argument('--control', type=Path, required=True)
    parser.add_argument('--current', type=Path)
    parser.add_argument('--save', action='store_true')
    args = parser.parse_args()
    report = compare(args.before, args.control, args.current)
    if args.save:
        with TABLE.open('xb') as out:
            out.write(report)
    if report != TABLE.read_bytes():
        raise ValueError('Recorded controls changed')
    print('PASS 29 cases, 18 unchanged outputs, 11 first failures with independent evidence')


if __name__ == '__main__':
    main()
