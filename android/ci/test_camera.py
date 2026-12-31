"""Interleaved Android jobs, round order and dropped samples."""
from copy import deepcopy
import json
import sys
import unittest

sys.dont_write_bytecode = True
from read_camera import CAMERA, MATCHES, ROUNDS, SCALES, read, validate


def events():
    for turn in ROUNDS:
        for variant in (('new', 'old') if turn == 2 else ('old', 'new')):
            for match in sorted(MATCHES):
                yield f'webview ({match}) MEASURE id={match} round={turn} variant={variant} bytes=100'
            for match in sorted(MATCHES):
                job = f'webview ({match}) '
                yield job + 'ReplayTest: 15ms replay sha256 ' + 'c' * 64 + ' pss=200KiB'
                for all_on in (False, True):
                    for scale in SCALES[turn-1:] + SCALES[:turn-1]:
                        row = dict(config=dict(id=match, all=all_on, at=60, x=300, y=600, scale=scale),
                                   round=turn, webview='100', renderer=123, elapsedMs=6001,
                                   costs=[1, 2, 3], pss=[dict(appKiB=70, rendererKiB=92)])
                        if all_on:
                            row.update(drag=[1] * 100, jumps=[2] * 100, pss=row['pss'] * 3)
                        yield job + CAMERA + json.dumps(row)
                yield job + 'INSTRUMENTATION_RESULT: result=PASS camera'


class CameraTest(unittest.TestCase):
    def test_pairing(self):
        rows = read(events())
        self.assertEqual(len(rows), 180)
        self.assertEqual(sum(len(r['pss']) for r in rows), 360)
        self.assertEqual(sum(len(r.get('drag', [])) for r in rows), 9000)
        for key in ('sha256', 'renderer', 'elapsedMs', 'pss', 'drag', 'jumps', 'costs', 'config'):
            bad = deepcopy(rows)
            tail = bad[-1]
            if key == 'config':
                tail[key]['x'] += 1
            elif key == 'sha256':
                tail[key] = 'b' * 64
            elif key in ('renderer', 'elapsedMs'):
                tail[key] = 0
            else:
                tail[key] = []
            with self.subTest(key=key), self.assertRaises(ValueError):
                validate(bad)

    def test_incomplete_or_out_of_order(self):
        rows = list(events())
        first = next(i for i, line in enumerate(rows) if CAMERA in line)
        for broken in (rows[:-1], rows[:first] + rows[first+1:], rows[:first+1] + rows[first:],
                       rows[:first] + rows[first:first+2][::-1] + rows[first+2:]):
            with self.assertRaises(ValueError):
                read(broken)


if __name__ == '__main__':
    unittest.main()
