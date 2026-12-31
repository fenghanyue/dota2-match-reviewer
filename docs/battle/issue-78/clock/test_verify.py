"""Clock proof tests. These use no Clarity installation or replay archive."""
from copy import deepcopy
import sys
import unittest

sys.dont_write_bytecode = True
from verify import ORIGINAL, git, ledger, observations, per_match, same_clock


class CheckClock(unittest.TestCase):
    def test_samples(self):
        content = git('show', ORIGINAL + ':docs/battle/7.42/innates.tsv')
        reports = per_match(content)
        self.assertEqual((len(reports), sum(r['rows'] for r in reports)), (27, 272))
        self.assertEqual(len({r['rawSHA256'] for r in reports}), 27)
        with self.assertRaisesRegex(ValueError, 'Incomplete raw rows'):
            per_match(content[:-1])
        with self.assertRaisesRegex(ValueError, 'Incomplete raw rows'):
            per_match(content.replace(b'\n', b'\r\n'))
        with self.assertRaisesRegex(ValueError, 'Unregistered raw rows'):
            per_match(content + b'unknown\textra\n')

    def test_ledger(self):
        content = git('show', ORIGINAL + ':docs/battle/7.42/innates.tsv')
        self.assertEqual(len(ledger(content)), 272)
        first = content.splitlines(keepends=True)[1]
        lines = content.splitlines(keepends=True)
        lines[1], lines[2] = lines[2], lines[1]
        with self.assertRaisesRegex(ValueError, 'Incomplete'):
            ledger(b''.join(lines))
        with self.assertRaisesRegex(ValueError, 'Incomplete'):
            ledger(content + first)
        with self.assertRaisesRegex(ValueError, 'Incomplete'):
            ledger(content.replace(first, first.split(b'\t')[0] + b'\n'))
        with self.assertRaisesRegex(ValueError, 'Incomplete'):
            ledger(content.splitlines()[0] + b'\n' + first)

    def test_match(self):
        row = ['study', 'observed', *[''] * 10, '75']
        expected = {('study', 'observed'): row}
        lines = ['\t'.join(row)]
        evidence = [
            'EVIDENCE\tresume\t7\t7\t0\t6\t0\t-1\t25',
            'EVIDENCE\tpause\t8\t7\t1\t6\t0\t-1\t25',
            'EVIDENCE\tresume\t10\t7\t2\t8\t25\t-1\t25',
            'EVIDENCE\tobserved\t12\t7\t2\t8\t75\t75\t25'
        ]
        clock = observations('study', expected, (lines, evidence))
        same_clock(clock, deepcopy(clock))
        with self.assertRaisesRegex(ValueError, 'Inconsistent original'):
            observations('study', expected, ([], evidence))
        with self.assertRaisesRegex(ValueError, 'opening'):
            observations('study', expected, (lines, evidence[1:]))
        with self.assertRaisesRegex(ValueError, 'Out-of-order'):
            observations('study', expected, (lines, [*evidence, evidence[1]]))
        with self.assertRaisesRegex(ValueError, 'Clock does not explain'):
            observations('study', expected, (lines, [*evidence[:-1], evidence[-1].replace('75', '76')]))
        with self.assertRaisesRegex(ValueError, 'Missing pause'):
            same_clock(clock[:-1], clock)
        for field in ('startTick', 'tick', 'serverPausedTicks'):
            bad = deepcopy(clock)
            bad[-1][field] += 1
            with self.assertRaisesRegex(ValueError, 'Different raw clocks'):
                same_clock(clock, bad)
        bad = deepcopy(clock)
        bad[2]['pausedTicks'] -= 1
        with self.assertRaisesRegex(ValueError, 'cumulative pause'):
            same_clock(clock, bad)


if __name__ == '__main__':
    unittest.main()
