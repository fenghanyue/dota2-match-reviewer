"""Invoker Scepter handoff checks, including stale and wrong-slot observations."""
from pathlib import Path
import runpy
import unittest

ROOT = Path(__file__).resolve().parents[4]
AUDIT = runpy.run_path(str(ROOT / 'scripts/audit-battle-upgrades.py'))


class Selection(unittest.TestCase):
    def setUp(self):
        self.data = {
            'id': '1122334455', 'startTick': 10, 'endTick': 35, 'heroNames': ['invoker'],
            'aghChanges': [[[10, 'none', 'none'], [20, 'active', 'none']]],
            'aghanimUpgrades': [['active', 'none']],
            'battle': {'names': ['invoker_quas', 'invoker_wex', 'invoker_exort'],
                       'casts': [[100, 0, 0, 0, 0, 42, 0, 0, 19, 0, 2],
                                 [110, 1, 0, 0, 0, 42, 0, 0, 19, 0, 2],
                                 [120, 2, 0, 0, 0, 42, 0, 0, 20, 0, 2]]}
        }

    def row(self, records, pending=True):
        requests = []

        def probe(ticks):
            requests.append(ticks)
            return records

        values = AUDIT['measure'](self.data, probe)
        self.assertEqual(requests, [{19}] if pending else [])
        return dict(zip([*AUDIT['FIELDS'], 'detail'], values[1:], strict=True))

    def test_original_packet_ledger(self):
        owner = AUDIT['RULES']['invoker']
        counts = {}
        identities = set()
        for match, row in owner['observations']():
            number, tick, slot, unit, flag, orb = row.split('\t')
            self.assertEqual(match, number)
            self.assertEqual((flag, orb), ('true', '0'))
            self.assertNotIn((number, tick, slot, unit), identities)
            identities.add((number, tick, slot, unit))
            counts[match] = counts.get(match, 0) + 1
        self.assertEqual(counts, {'9166599963': 7, '9167099957': 4, '9168299909': 1, '9169499873': 2})

    def test_same_tick_and_selection_boundary(self):
        row = self.row({(19, 0, 42): ('true', '0')})
        self.assertEqual(row['祈求者待选'], 2)
        self.assertEqual(row['与当时相符'], 1)
        self.assertEqual(row['其他差异'], 0)
        self.assertEqual(row['detail'], 'invoker_quas@100#19|invoker_wex@110#19')

    def test_reject_unrelated_or_incomplete_evidence(self):
        for records in [{}, {(19, 0, 42): ('true', '1')}, {(19, 0, 42): ('false', '0')},
                        {(19, 0, 43): ('true', '0')}, {(19, 1, 42): ('true', '0')},
                        {(20, 0, 42): ('true', '0')}]:
            with self.subTest(records=records):
                row = self.row(records)
                self.assertEqual(row['祈求者待选'], 0)
                self.assertEqual(row['其他差异'], 2)
                self.assertEqual(row['detail'], '—')

    def test_other_slot_and_shard_never_substitute(self):
        self.data['heroNames'] = ['fixture']
        self.assertEqual(self.row({}, False)['其他差异'], 2)
        self.data['heroNames'] = ['invoker']
        for cast in self.data['battle']['casts'][:2]:
            cast[10] = 6
        self.assertEqual(self.row({}, False)['其他差异'], 2)

    def test_duplicate_or_reversed_packet(self):
        for tick in [9, 10, 36]:
            with self.subTest(tick=tick), self.assertRaises(ValueError):
                self.data['aghChanges'][0][1][0] = tick
                self.row({})


if __name__ == '__main__':
    unittest.main()
