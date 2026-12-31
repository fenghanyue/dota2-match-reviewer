"""Offline tests for resume safety. No DEM or Java runtime required."""
import json
from pathlib import Path
import runpy
import tempfile
import unittest

batch = runpy.run_path(str(Path(__file__).with_name('export_batch.py')))


class ReceiptTest(unittest.TestCase):
    def test_integrity(self):
        with tempfile.TemporaryDirectory() as name:
            work = Path(name)
            data, proof = work / 'match.json', work / 'receipt'
            identity = dict(id='9000000001', archive='first', parser='fixture')
            data.write_bytes(b'{"ok":1}')
            check = batch['verified']
            self.assertFalse(check(proof, data, identity))
            proof.write_text('{"incomplete"')
            self.assertFalse(check(proof, data, identity))
            proof.write_text(json.dumps(dict(identity=identity, bytes=data.stat().st_size,
                                             sha256=batch['digest'](data))))
            self.assertTrue(check(proof, data, identity))
            for field in identity:
                self.assertFalse(check(proof, data, {**identity, field: 'changed'}))
            data.write_bytes(b'{"ok":0}')
            self.assertFalse(check(proof, data, identity))
            data.write_bytes(b'{}')
            self.assertFalse(check(proof, data, identity))

    def test_magic(self):
        with tempfile.TemporaryDirectory() as name:
            temp = Path(name)
            raw = temp / 'input.dem'
            raw.write_bytes(b'PBDEMS2\0')
            self.assertEqual(batch['unpack'](raw, temp), raw)
            raw.write_bytes(b'not a dem')
            with self.assertRaises(ValueError):
                batch['unpack'](raw, temp)


if __name__ == '__main__':
    unittest.main()
