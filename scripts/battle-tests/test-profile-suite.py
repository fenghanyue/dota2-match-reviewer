"""Verify that incomplete sweeps cannot supply medians."""
from pathlib import Path
import runpy
import unittest

profile = runpy.run_path(str(Path(__file__).with_name('profile-suite.py')))


class Timing(unittest.TestCase):
    def setUp(self):
        self.rows = [dict(trial=i, code=0, passed=1, failed=0, missing=0, jobs=1, samples=['a'],
                          planSha256='same', wallSeconds=value, cpuSeconds=i)
                     for i, value in enumerate([12, 91, 4], 1)]

    def test_median(self):
        item = profile['summarize'](self.rows, 3)
        self.assertEqual(item['medianWallSeconds'], 12)
        self.assertEqual(item['medianCpuSeconds'], 2)

    def test_missing_failure_and_changed_scope(self):
        self.assertEqual(profile['summarize'](self.rows[:2], 2), {'status': 'incomplete'})
        for key in ('code', 'failed', 'missing'):
            rows = [dict(self.rows[0], **{key: 1}), *self.rows[1:]]
            self.assertEqual(profile['summarize'](rows, 3), {'status':'incomplete'})
        for key, value in [('planSha256', 'other'), ('trial', 2)]:
            with self.assertRaises(ValueError):
                profile['summarize']([dict(self.rows[0], **{key:value}), *self.rows[1:]], 3)

    def test_job_set(self):
        data = dict(impact={'ids':['x','b']}, jobs=[{'ids':['y','b']}, {'ids':['x','b']}])
        result = profile['scope'](data)
        self.assertEqual(result['samples'], ['b','x','y'])
        self.assertEqual(result['involved'], ['x','b'])


if __name__ == '__main__':
    unittest.main()
