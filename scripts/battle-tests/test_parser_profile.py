import copy
import json
from pathlib import Path
import runpy
import unittest

SUITE = runpy.run_path(str(Path(__file__).resolve().parents[1] / 'benchmark-replay-suite.py'))
validate = SUITE['PROFILE']['validate']


class ParserProfileTest(unittest.TestCase):
    def test_order(self):
        expected = {'new', 'baseline', 'profile'}
        orders = [SUITE['sequence'](r) for r in (1, 2, 3)]
        for order in [*orders, *zip(*orders)]:
            self.assertEqual(set(order), expected)

    def test_accounting(self):
        def timed(key, own, total):
            return dict(name=key, calls=1, events=1, selfMs=own, totalMs=total, share=own / 8)
        owners = {'alpha', 'beta'}
        data = dict(observed=['alpha'], active=['alpha'], inactive=['beta'],
                    installed=['alpha'], executed=['alpha'], peakKiB=2048, elapsedMs=8,
                    modules=[timed('export', 2, 8), timed('hero.alpha.observe', 4, 6),
                             timed('reader', 2, 2)], owners=[timed('hero.alpha', 4, 6)])
        validate(json.loads(json.dumps(data)), owners)
        for key, bad in (('inactive', []), ('installed', ['beta']), ('active', []), ('owners', []),
                         ('modules', data['modules'] + [data['modules'][0]])):
            with self.assertRaises(ValueError):
                validate({**data, key: bad}, owners)
        for group, i, prop, value in (('modules', 1, 'events', 0), ('owners', 0, 'share', .25),
                                      ('modules', 0, 'totalMs', 7), ('modules', 2, 'selfMs', 4)):
            altered = copy.deepcopy(data)
            altered[group][i][prop] = value
            with self.assertRaises(ValueError):
                validate(altered, owners)


if __name__ == '__main__':
    unittest.main()
