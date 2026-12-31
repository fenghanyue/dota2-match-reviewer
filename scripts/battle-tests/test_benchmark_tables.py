"""Counterexamples for pairing, timing, data volume and output identity."""
import json
from pathlib import Path
import sys
import tempfile
import unittest

sys.dont_write_bytecode = True
from performance import browser, desktop, imports, metrics


class BenchmarkTableTest(unittest.TestCase):
    def test_complete_pairs_only(self):
        options = dict(id=['a', 'b'], build=['old', 'new'])
        rows = [dict(id=name, build=build, round=r) for name in options['id']
                for build in options['build'] for r in (3, 1, 2)]
        paired = metrics.groups(rows, **options)
        self.assertEqual([v['round'] for v in paired['b', 'old']], [1, 2, 3])
        for invalid in [rows[:-1], rows[3:], rows + [rows[0]], rows + [{**rows[0], 'id': 'c'}],
                        rows[:-1] + [{**rows[-1], 'round': 0}]]:
            with self.assertRaises(ValueError):
                metrics.groups(invalid, **options)

    def test_median_of_percentiles(self):
        rows = [[1] * 40, list(range(20)), [100] * 4]
        self.assertEqual(metrics.middle(rows, metrics.p95), 19)
        self.assertNotEqual(metrics.p95(sum(rows, [])), 19)
        self.assertEqual(metrics.pair(1.0, 1.0049), '1.00 → 1.00 (+0.5%)')
        for bad in ([], [-1], [float('inf')], [float('nan')], [False]):
            with self.assertRaises(ValueError):
                metrics.p95(bad)

    def test_reject_partial_browser_probes(self):
        row = dict(roster=10, ready=55, updatesPerSecond=10, rafPerSecond=20, heap=500,
                   drag=[1] * 80, frames=[4] * 180, playback=[2], all=True,
                   retained=[400, 402, 403], modules=['a', 'b'], build='new')
        browser.validate_web(row)
        for key, bad in [('frames', [4] * 179), ('drag', [1] * 79), ('playback', []),
                         ('retained', [1, 2]), ('modules', ['a', 'a']), ('updatesPerSecond', 0)]:
            with self.assertRaises(ValueError):
                browser.validate_web({**row, key: bad})

    def test_roster(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / 'header'
            names = ['hero' + str(n) for n in range(10)]
            for value in ({}, dict(heroNames=[*names, 'extra']), dict(heroNames=[''] * 10)):
                path.write_text(json.dumps(value))
                with self.assertRaises(ValueError):
                    desktop.SUITE['roster'](path)
            path.write_text(json.dumps(dict(heroNames=names)))
            self.assertEqual(desktop.SUITE['roster'](path), names)

    def test_android_identity(self):
        ids = metrics.IDS
        reference = {match: ('a' * 64, 12345) for match in ids}
        rows = [dict(id=m, variant=v, round=r, apkBytes=10000, readyMs=2,
                     sha256='a' * 64, replayBytes=12345, importPeakSamplePssKiB=12,
                     pagePeakSamplePssKiB=10, frameP95Ms=3, frameMedianMs=2, updates=36,
                     updatesPerSecond=6, playbackPssKiB=8, startMs=15, publishedMs=25, importMs=10)
                for m in ids for r in metrics.ROUNDS for v in ('old', 'new')]
        with tempfile.TemporaryDirectory() as tmp:
            file = Path(tmp) / 'android-paired.jsonl'
            def run(change):
                data = [*rows[:-1], {**rows[-1], **change}]
                file.write_text(''.join(json.dumps(row) + '\n' for row in data))
                return imports.android(file.parent, reference)
            self.assertIn(ids[-1], '\n'.join(run({})))
            for change in (dict(replayBytes=9999), dict(sha256='b' * 64),
                           dict(importMs=100), dict(frameMedianMs=5)):
                with self.assertRaises(ValueError):
                    run(change)


if __name__ == '__main__':
    unittest.main()
