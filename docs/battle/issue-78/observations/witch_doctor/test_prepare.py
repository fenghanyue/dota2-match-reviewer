"""Adversarial checks for the second path from receipts to the map tables."""
import copy
import gzip
import json
from pathlib import Path
import unittest

from prepare import bind, body, digest, PACKETS


class SourceChecks(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        raw = gzip.decompress(Path(__file__).with_name('proof.json.gz').read_bytes())
        if digest(raw) != PACKETS:
            raise ValueError('Unexpected proof file')
        cls.sample = json.loads(raw)[0]

    def setUp(self):
        self.entry = copy.deepcopy(self.sample)
        self.receipt = self.entry['original'].encode()
        self.initial = body(self.receipt, self.entry['id'])
        expected = body(self.entry['resolved'].encode(), self.entry['id'])
        self.units = {'digest': self.entry['replay'],
                      'targets': {'attacks': expected['attacks'], 'spells': expected['spells'],
                                  'ended': expected['curves']}}

    def result(self):
        return bind(self.entry,self.initial,self.units,self.receipt)

    def test_complete(self):
        self.assertEqual(self.result(),self.entry['resolved'].encode())

    def test_wrong_game(self):
        self.units['digest'] = '0'*64
        with self.assertRaises(ValueError):
            self.result()

    def test_altered_original(self):
        self.receipt += b' '
        with self.assertRaises(ValueError):
            self.result()

    def test_missing_shot(self):
        self.entry['proofs'].pop()
        with self.assertRaises(ValueError):
            self.result()

    def test_extra_midpoint(self):
        self.units['targets']['attacks'] += 1
        with self.assertRaises(ValueError):
            self.result()

    def test_wrong_counters(self):
        mid = self.entry['id']
        source = self.entry['resolved'].encode()
        for field, value in [('shots',0),('spells',0),('attacks',0),('curves',1000),
                             ('connections',500),('maxTime',71),('maxPosition',1.001),
                             ('damage',{}),('missing',[[0]]),('errors',[[0]])]:
            with self.subTest(field=field):
                counters=body(source,mid)
                counters[field]=value
                self.entry['resolved'] = 'PASS '+mid+' '+json.dumps(counters)+'\n'
                with self.assertRaises(ValueError):
                    self.result()


if __name__ == '__main__':
    unittest.main()
