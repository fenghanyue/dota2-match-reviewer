"""Offline contracts for complete runner provenance, group sizes and private callbacks."""
import json
from hashlib import sha256
from pathlib import Path
import sys
import tempfile
import unittest

sys.dont_write_bytecode = True
from map_units.records import Tables, Evidence, observe
from map_units.results import descriptors, load, receipt
from map_units.stage import assemble


class Reports(unittest.TestCase):
    def setUp(self):
        scratch = tempfile.TemporaryDirectory()
        self.addCleanup(scratch.cleanup)
        self.root = Path(scratch.name)
        self.audit = {'inputs': [], 'retries': [], 'files': {}}
        self.registry = {
            ('rows', None): {'script': 'proof.cjs', 'stage': 'raw', 'samples': 'reference', 'each': True},
            ('teleports', 'units'): {'script': 'group.cjs', 'stage': 'real', 'samples': 'units'},
        }
        self.reports = {name: self.root / name for name in ('samples', 'units')}
        self.cohorts = {'samples': {'1'}, 'units': {'2', '3'}}
        for name, folder in self.reports.items():
            folder.mkdir()
            for table in ('matches', 'vision', 'map', 'aim', 'fields', 'forms', 'inventory'):
                self.table(folder, table, self.cohorts[name])

    @staticmethod
    def table(folder, name, ids):
        (folder / f'{name}.tsv').write_text('比赛\n' + ''.join(f'{mid}\n' for mid in sorted(ids)), encoding='utf8')

    def fixture(self, name, ids=('1', '2', '3'), group=True, failure=None, legacy=False):
        run = self.root / name
        run.mkdir()
        tests, results = [], []

        def add(key, output, variant, ids):
            directory = run / key
            directory.mkdir()
            rule = self.registry[output, variant]
            test = dict(rule, mapOutput=output, variant=variant, key=key, ids=ids)
            tests.append(test)
            results.append(dict(key=key, stage=test['stage'], ids=ids, status='failed' if failure == key else 'passed',
                                command=['node', '--expose-gc', '/source/' + rule['script']], code=0, missing=[]))
            if variant:
                self.table(directory, 'teleports', ids)
            else:
                (directory / 'stdout.log').write_text('PASS ' + ids[0] + ' {"n":42}\n', encoding='utf8')

        for mid in ids:
            add('row-' + mid, 'rows', None, [mid])
        if group:
            add('group', 'teleports', 'units', ['2', '3'])
        options = dict(root='/source', legacySuite=legacy)
        (run / 'plan.json').write_text(json.dumps(dict(options=options, jobs=tests)), encoding='utf8')
        (run / 'results.ndjson').write_text(''.join(json.dumps(r) + '\n' for r in results), encoding='utf8')
        return run

    def collect(self, runs, retries=()):
        jobs = load(runs, retries, self.registry, self.audit)
        work = self.root / 'work'
        assemble(work, self.audit, self.reports, self.cohorts, jobs, self.registry)
        return work

    def test_restored_results_keep_original_failure(self):
        work = self.collect([self.fixture('old', failure='row-2')], [self.fixture('fixed', ('2',), False)])
        self.assertEqual(self.audit['retries'][0]['status'], 'failed')
        self.assertEqual(self.audit['counts'], {'rows': 3, 'teleports/units': 2})
        self.assertEqual((work / 'rows/2.pass').read_bytes(), b'PASS 2 {"n":42}\n')
        self.assertEqual(self.audit['files']['rows/2.pass']['source'], str(self.root / 'fixed'))

    def test_supplement_keeps_the_failed_source(self):
        run = self.fixture('failed', failure='row-2')
        supplement = self.fixture('supplement', ('2',), False)
        plan = supplement / 'plan.json'
        content = json.loads(plan.read_bytes())
        content['options']['supplement'] = str(run)
        plan.write_text(json.dumps(content), encoding='utf8')
        error = run / 'row-2/stderr.log'
        error.write_bytes(b'failure at 5')
        info = {'failed': {'id': '2', 'ms': 5, 'handle': 7}, 'observed': [{'ms': 5, 'handle': 7}],
                'errorHash': sha256(error.read_bytes()).hexdigest()}
        log = supplement / 'row-2/stdout.log'
        log.write_text('OBSERVED ' + json.dumps(info) + '\nPASS 2 {}\n', encoding='utf8')
        self.collect([run], [supplement])
        with self.assertRaisesRegex(ValueError, 'needs an original'):
            load([supplement], [], self.registry, self.audit)
        info['observed'][0]['ms'] += 1
        log.write_text('OBSERVED ' + json.dumps(info) + '\nPASS 2 {}\n', encoding='utf8')
        with self.assertRaisesRegex(ValueError, 'missing from supplemental'):
            load([run], [supplement], self.registry, self.audit)
        error.write_bytes(b'changed failure')
        with self.assertRaisesRegex(ValueError, 'Changed original'):
            load([run], [supplement], self.registry, self.audit)

    def test_output_and_invocation_must_be_exact(self):
        run = self.fixture('archive')
        path = run / 'row-2/stdout.log'
        for line in ('', 'PASS 1 {}', 'PASS 2 [', 'PASS 2 false', 'PASS 2 {}\nPASS 2 {}'):
            path.write_text(line, encoding='utf8')
            with self.assertRaises(ValueError):
                receipt(path, '2')
        results = run / 'results.ndjson'
        rows = results.read_text().splitlines()
        for bad in (rows[:-1], rows + rows[:1], [rows[0].replace('proof.cjs', 'other.cjs'), *rows[1:]]):
            results.write_text('\n'.join(bad), encoding='utf8')
            with self.assertRaises(ValueError):
                load([run], [], self.registry, self.audit)

    def test_different_exports_and_duplicate_success(self):
        old = self.fixture('old')
        new = self.fixture('new', legacy=True)
        conflict = self.fixture('repeat', ('2',), False)
        (conflict / 'row-2/stdout.log').write_text('PASS 2 [43]\n', encoding='utf8')
        for runs, retries in (([old, old], []), ([old], [new]), ([old], [conflict])):
            with self.assertRaises(ValueError):
                load(runs, retries, self.registry, self.audit)

    def test_incomplete_group(self):
        run = self.fixture('missing-one', ('1', '2'))
        with self.assertRaisesRegex(ValueError, 'Incomplete or extra'):
            self.collect([run])

    def test_failed_command(self):
        with self.assertRaisesRegex(ValueError, 'is failed'):
            self.collect([self.fixture('failed', failure='row-1')])

    def test_duplicate_match(self):
        self.table(self.reports['samples'], 'vision', ['1', '1'])
        with self.assertRaisesRegex(ValueError, 'Duplicate'):
            self.collect([self.fixture('duplicate')])

    def test_column_collisions_and_mutations(self):
        tables = Tables()
        tables.part('matches', 0, [1])
        with self.assertRaisesRegex(ValueError, 'Duplicate'):
            tables.part('matches', 0, [1])
        with self.assertRaisesRegex(ValueError, 'Incomplete'):
            tables.finish_match()
        row = Evidence('1', proof={'values': [1]})
        observe(lambda e, _: e.proof['values'].clear(), row)
        self.assertEqual(row.proof, {'values': [1]})
        self.assertTrue(descriptors())


if __name__ == '__main__':
    unittest.main()
