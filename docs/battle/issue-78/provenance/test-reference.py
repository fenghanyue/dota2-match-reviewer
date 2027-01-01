"""Negative controls for the comparison between two legacy test runs."""
import hashlib
import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.dont_write_bytecode = True
from reference import CHECK, CUE, MECHANICS, REJECTIONS, rejections, signatures


class OldChecks(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.raw = Path(temp.name) / 'units'
        self.review = Path(temp.name) / 'reviewed'
        self.raw.mkdir()
        self.review.mkdir()
        self.source = self.lock(self.raw, MECHANICS[0])
        self.row = dict(id=CUE, group='units', source=self.source, status='failed', error=REJECTIONS[CUE])

    @staticmethod
    def lock(folder, version, player='unchanged', node='v24.19.0'):
        files = {CHECK:version, 'web/battle.js':player}
        digest = hashlib.sha256(node.encode())
        for key, value in sorted(files.items()):
            digest.update(f'{key}\0{value}'.encode())
        (folder / 'sources.lock').write_text(json.dumps(dict(
            files=files, node=node, source=digest.hexdigest(), prior=True)))
        return digest.hexdigest()

    def test_only_reviewed_file_allowed(self):
        after = self.lock(self.review, MECHANICS[1])
        self.assertEqual(signatures(self.raw, self.review), (self.source, after))
        for variant in ({'player':'edited'}, {'node':'previous'}):
            self.lock(self.review, MECHANICS[1], **variant)
            with self.assertRaises(ValueError):
                signatures(self.raw, self.review)
        self.lock(self.review, MECHANICS[0])
        with self.assertRaises(ValueError):
            signatures(self.raw, self.review)

    def test_original_rejection_required(self):
        events = self.raw / 'trial.ndjson'
        with self.assertRaises(ValueError):
            rejections(self.raw, {CUE}, self.source)
        for change in ({'id':'9165034472'}, {'group':'samples'}, {'error':'another condition'},
                       {'status':'verified'}, {'source':'later'}):
            events.write_text(json.dumps(self.row | change))
            with self.assertRaises(ValueError):
                rejections(self.raw, {CUE}, self.source)
        events.write_text((json.dumps(self.row) + '\n') * 2)
        self.assertEqual(rejections(self.raw, {CUE}, self.source), {CUE:2})


if __name__ == '__main__':
    unittest.main()
