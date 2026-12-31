"""Check the Android timing reader with interleaved jobs and corrupt evidence."""
import unittest
from read_benchmark import MATCHES, read


def log():
    for index in range(1, 4):
        versions = ('new', 'old') if index == 2 else ('old', 'new')
        for version in versions:
            for match in sorted(MATCHES):
                yield f'webview ({match}) MEASURE id={match} round={index} variant={version} bytes=42'
            for match in sorted(MATCHES):
                job = f'webview ({match}) '
                yield job + 'INSTRUMENTATION_RESULT: result=PASS sample peak PSS 741 KiB'
                for _ in range(2):
                    yield job + 'ReplayTest: 10ms start DEM pss=12KiB'
                    yield job + 'ReplayTest: 80ms validate 123 pss=705KiB'
                    yield job + 'ReplayTest: 82ms replay sha256 ' + 'b' * 64 + ' pss=712KiB'
                    yield job + f'ReplayTest: 95ms published {match} pss=735KiB'
                yield job + 'INSTRUMENTATION_RESULT: result=PASS sample peak PSS 461 KiB'
                yield job + 'ReplayTest: 120ms ready in 41ms [394,828,1.5,10] pss=289KiB'
                yield job + 'ReplayTest: 6150ms "PASS updates=90 median(ms)=8.3 p95(ms)=12 updates/s=15.0" pss=290KiB'
                yield job + 'ReplayTest: 6240ms "PASS fixture 8x all 23" pss=332KiB'
                yield job + 'ReplayTest: 12250ms "PASS updates=60 median(ms)=18 p95(ms)=23 updates/s=10.0" pss=401KiB'


class BenchmarkTest(unittest.TestCase):
    def test_import_and_two_playbacks(self):
        rows = read(log(), compare=True)
        self.assertEqual(len(rows), 30)
        for row in rows:
            self.assertEqual(row['importMs'], 85)
            self.assertEqual(row['readyMs'], 41)
            self.assertEqual(row['importPeakSamplePssKiB'], 741)
            self.assertEqual(row['pagePeakSamplePssKiB'], 461)
            self.assertEqual(row['frameP95Ms'], 12)
            self.assertEqual(row['updates'], 90)
            self.assertEqual(row['zoom8All']['frameP95Ms'], 23)
            self.assertEqual(row['zoom8All']['updates'], 60)

    def test_no_partial_runs_or_mismatched_hashes(self):
        for corrupt in ('MEASURE', 'start DEM', 'sample peak PSS', 'ready in', 'PASS updates=60'):
            rows = list(log())
            index = next(i for i, line in enumerate(rows) if corrupt in line)
            rows.pop(index)
            with self.subTest(corrupt=corrupt):
                if corrupt == 'start DEM':
                    # Equivalent copies are allowed, conflicting clock values must fail.
                    rows.insert(index, 'webview (' + min(MATCHES) + ') ReplayTest: 12ms start DEM pss=9KiB')
                with self.assertRaises(ValueError):
                    read(rows, compare=True)
        rows = list(log())
        for index in range(len(rows) - 11, len(rows)):
            rows[index] = rows[index].replace('b' * 64, 'a' * 64)
        with self.assertRaisesRegex(ValueError, 'Export changed'):
            read(rows, compare=True)


if __name__ == '__main__':
    unittest.main()
