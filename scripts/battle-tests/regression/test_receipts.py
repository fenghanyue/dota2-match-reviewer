#!/usr/bin/env python3
"""Exercise preservation of byte failures, all samples, timers and exact table contents."""
import hashlib
import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

sys.dont_write_bytecode = True
import corpus
import jobs
from report import tsv


class Receipts(unittest.TestCase):
    def setUp(self):
        work = tempfile.TemporaryDirectory()
        self.addCleanup(work.cleanup)
        self.path = Path(work.name)

    def write(self, file, obj):
        (self.path / file).write_text(json.dumps(obj) + '\n', encoding='utf-8')

    def test_groups(self):
        self.assertEqual(len(corpus.manifest()), 165)
        self.assertEqual(len(corpus.TABLES), 22)

    def test_archive(self):
        sample = self.path / '123_1.dem.bz2'
        sample.write_bytes(b'original')
        digest = corpus.sha(sample)
        self.assertEqual(corpus.archive_digest(self.path, '123', digest), digest)
        sample.write_bytes(b'different')
        with self.assertRaises(ValueError):
            corpus.archive_digest(self.path, '123', digest)
        (self.path / '123_2.dem.bz2').write_bytes(b'original')
        with self.assertRaises(ValueError):
            corpus.archive_digest(self.path, '123', digest)

    def test_export_binding(self):
        data = self.path / '1.v8.gz'
        data.write_bytes(b'snapshot')
        record = dict(key=dict(schema=1, id='1', group='units', full=False, source='inputs',
                               boundary=True, export='original'),
                      checksum=corpus.sha(data), stats=dict(seconds=2, cpu=1, peakKiB=100, times=3,
                                                          differences=[]))

        def check():
            self.write('1.json', record)
            return corpus.receipt(self.path, 'inputs', 'units', '1', 'original')
        self.assertEqual(check()['times'], 3)
        for key, bad in [('boundary', False), ('source', 'older'), ('export', 'other')]:
            with self.subTest(key=key), patch.dict(record['key'], {key: bad}), self.assertRaises(ValueError):
                check()
        with patch.dict(record['stats'], {'differences': ['failure']}), self.assertRaises(ValueError):
            check()
        data.write_bytes(b'truncated')
        with self.assertRaises(ValueError):
            check()

    def test_changed_lock(self):
        digest = hashlib.sha256(b'nodepath\0abc').hexdigest()
        lock = dict(node='node', prior=True, source=digest, files={'path': 'abc'})
        self.write('sources.lock', lock)
        self.assertEqual(corpus.parts_lock(self.path, True), digest)
        lock['files']['new'] = '123'
        self.write('sources.lock', lock)
        with self.assertRaises(ValueError):
            corpus.parts_lock(self.path, True)

    def test_tables(self):
        a, b = self.path / 'old', self.path / 'new'
        for folder in (a, b):
            folder.mkdir()
            for name in corpus.TABLES:
                (folder / f'{name}.tsv').write_bytes(tsv('比赛 value', [('1', 2), ('2', 3)]))
        self.assertEqual(len(corpus.read_table(a, 'vision', ['1', '2'])), 2)
        (b / 'vision.tsv').write_bytes(tsv('比赛 value', [('2', 3), ('1', 2)]))
        self.assertEqual([r[1] for r in corpus.table_pairs('units', a, b) if not r[-1]], ['vision'])
        with self.assertRaises(ValueError):
            corpus.read_table(b, 'vision', ['1', '2'])
        (b / 'unexpected.tsv').touch()
        with self.assertRaises(ValueError):
            list(corpus.table_pairs('units', a, b))

    def test_preserve_failure(self):
        cfg = dict(only=[], modules=[], owners=[], ids=[], changed=[], legacySuite=False, stages=['bytes'])
        impact = dict(full=True, ids=list(corpus.manifest()))
        test = dict(script='byte-comparison', key='byte-one', stage='bytes', ids=impact['ids'][:1])
        cpu = dict(complete=True, ticksPerSecond=100, runnerUserUs=500000, runnerSystemUs=0,
                   childUserTicks=50, childSystemTicks=10, userSeconds=1, systemSeconds=.1, seconds=1.1)
        row = dict(test, status='failed', seconds=2, cpu=cpu, before='a', after='b')
        stage = dict(passed=0, failed=1, missing=0, seconds=2)
        summary = dict(stage, jobs=1, stages={'bytes': stage}, cpu=cpu, issues=['byte-one'])

        def check():
            self.write('plan.json', dict(options=cfg, impact=impact, jobs=[test]))
            self.write('results.ndjson', row)
            self.write('summary.json', summary)
            return jobs.suite(self.path, 'exported', 'bytes')
        stats, details = check()
        self.assertEqual(stats[5], 1)
        self.assertEqual(details[0]['status'], 'failed')
        for target, bad in [(summary, dict(issues=[])), (row, dict(after='a')), (row, dict(ids=[])),
                            (cpu, dict(complete=False)), (cpu, dict(seconds=0)), (cfg, dict(only=['x'])),
                            (impact, dict(ids=impact['ids'][:-1]))]:
            with self.subTest(change=bad), patch.dict(target, bad), self.assertRaises(ValueError):
                check()


if __name__ == '__main__':
    unittest.main()
