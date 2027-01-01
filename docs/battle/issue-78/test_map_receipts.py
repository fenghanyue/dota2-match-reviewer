"""Independently verify that a retry keeps the exact first attempt and group."""
from hashlib import sha256
import json
from pathlib import Path
from runpy import run_path
from tempfile import TemporaryDirectory
import unittest

checks = run_path(str(Path(__file__).with_name('check-map-tables.py')))


class VerifyRetry(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        root = Path(tmp.name)
        key = 'historical-test'
        self.row = {'key': key, 'status': 'failed', 'repeatedStatus': 'passed'}
        self.runs = {}
        for name, state in [('original', 'failed'), ('repeat', 'passed')]:
            folder = root / name
            (folder / key).mkdir(parents=True)
            self.row[name] = str(folder)
            record = {'key': key, 'status': state, 'ids': ['first', 'second']}
            self.runs[folder] = {key: [(json.dumps(record).encode(), record)]}
            (folder / key / 'stdout.log').write_bytes(b'PASS' if state == 'passed' else b'')
            (folder / key / 'stderr.log').write_bytes(b'failure' if state == 'failed' else b'')

    def proof(self, **change):
        return checks['retry_evidence']({**self.row, **change}, self.runs)

    def test_first_attempt(self):
        proof = self.proof()
        self.assertEqual(proof['original']['stderrSha256'], sha256(b'failure').hexdigest())
        self.assertEqual(proof['repeat']['stdoutSha256'], sha256(b'PASS').hexdigest())
        self.assertNotEqual(proof['original']['rowSha256'], proof['repeat']['rowSha256'])
        error = Path(self.row['original']) / self.row['key'] / 'stderr.log'
        error.write_bytes(b'changed')
        self.assertNotEqual(self.proof(), proof)
        error.unlink()
        with self.assertRaises(FileNotFoundError):
            self.proof()

    def test_incorrect_pairing(self):
        for change in [{'status': 'passed'}, {'repeatedStatus': 'failed'}, {'key': '../file'}]:
            with self.assertRaises(ValueError):
                self.proof(**change)
        retry = self.runs[Path(self.row['repeat'])][self.row['key']]
        retry[0][1]['ids'].reverse()
        with self.assertRaisesRegex(ValueError, 'Different inputs'):
            self.proof()
        retry.append(retry[0])
        with self.assertRaisesRegex(ValueError, 'repeated job'):
            self.proof()
        retry.clear()
        with self.assertRaisesRegex(ValueError, 'Missing'):
            self.proof()


if __name__ == '__main__':
    unittest.main()
