"""Load report callbacks from the source that owns the observed event key."""
from collections import defaultdict
from copy import deepcopy
import json
import runpy

from .records import Evidence, observe
from .tables import ROOT, test


class Registry:
    def __init__(self, owners=None):
        self.ordered = []
        self.keys = {}
        self.effects = set()
        for file in sorted((ROOT / 'battle').glob('*/*/audit/map_units.py')):
            owner = file.parents[1].name
            if owners and owner not in owners:
                continue
            manifest = json.loads((file.parents[1] / 'manifest.json').read_text(encoding='utf8'))
            rule = runpy.run_path(str(file))
            key = rule['KEY']
            if owner != manifest['id'] or key not in manifest['skills'] or key in self.keys:
                raise ValueError(f'Invalid or repeated source {key} in {file}')
            self.keys[key] = rule
            if rule.get('EFFECT', True):
                self.effects.add(key)
            self.ordered.append(rule)
        self.ordered.sort(key=lambda item: (item['RANK'], item['KEY']))
        if not self.ordered:
            raise ValueError('No registered sources selected')

    def handlers(self, name):
        return (rule[name] for rule in self.ordered if name in rule)

    def test(self):
        for rule in self.ordered:
            rule['self_test']()
            print('PASS', rule['KEY'])

    def on_aim(self, work, mid, row, tables):
        rule = self.keys.get(row['内部名'])
        if rule and 'on_aim' in rule:
            evidence = Evidence(mid, current=row, fact=test(work / rule['STREAM'], mid))
            tables.merge(observe(rule['on_aim'], evidence))

    def inputs(self, work, mid, checks, previous, proof, shots, original):
        # Pass the same raw records to independent callbacks. A keyed packet
        # stream must agree with the complete set of requested source keys.
        wanted = defaultdict(set)
        cases = {}
        for rule in self.ordered:
            if 'check' not in rule:
                continue
            key = rule['KEY']
            pair = mid, key
            row = checks.get(pair)
            if 'active' in rule and not rule['active'](deepcopy(row)):
                continue
            entry = Evidence(mid, row, previous.get(pair, {}), original, proof, shots)
            if 'MAPPING' in rule:
                wanted[rule['MAPPING']].add(key)
            elif 'STREAM' in rule:
                entry.fact = test(work / rule['STREAM'], mid)
            cases[key] = entry
        for stream, keys in wanted.items():
            rows = test(work / stream, mid)
            if set(rows) != keys:
                raise ValueError(f'{mid} unexpected keys in {stream}')
            for key, row in rows.items():
                cases[key].fact = row
        markers = sum(cases[key].fact['unitMarkers'] for key in wanted.get('connections', ()))
        if markers != shots['connections']:
            raise ValueError(f'{mid} independent connection counts differ')
        for key, row in shots['special'].items():
            if key not in cases or not self.keys[key].get('SPECIAL'):
                raise ValueError(f'{mid} {key} inconsistent projectile sample')
            cases[key].fact = row
        return cases

    def prepare(self, cases, missing):
        remaining = list(missing)
        notes = {}
        for key, evidence in cases.items():
            rule = self.keys[key]
            if 'exclude' in rule:
                remaining = rule['exclude'](deepcopy(evidence), deepcopy(remaining))
            if 'notes' in rule:
                for token, label in rule['notes'](deepcopy(evidence)).items():
                    if token in notes:
                        raise ValueError(f'Duplicate report annotation {token}')
                    notes[token] = label
        return remaining, notes

    def evaluate(self, tables, cases, targets, notes):
        for key, case in cases.items():
            case.targets, case.notes = targets, notes
            tables.merge(observe(self.keys[key]['check'], case))
