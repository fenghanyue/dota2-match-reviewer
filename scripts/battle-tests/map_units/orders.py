"""Cross-check the published order counts and collect all observed target modes."""
from collections import Counter
import json

from .tables import ROOT

ORDER_FIELDS = ('total', 'point', 'unit', 'other', 'missing', 'raw', 'bound', 'self')


def mixed_orders(usage, inventory):
    """Count both order types across matches, then split by upgrades at cast time."""
    behavior = json.loads((ROOT / 'scripts/battle-behavior-7.42.json').read_text())
    groups, examples = {}, {}
    seen = {'point': set(), 'unit': set()}
    # Keep examples independent of the order in which cohorts are loaded.
    for mid, rows in sorted(usage.items()):
        for row in rows:
            k, bits = row['key'], row['bits']
            groups.setdefault((k, bits), Counter()).update({f: row[f] for f in ORDER_FIELDS})
            for mode, name in [('point', 'firstPoint'), ('unit', 'firstUnit')]:
                if row[mode]:
                    seen[mode].add(k)
                    examples.setdefault((k, bits, mode), f"{mid}@{row[name]}")

    result = []
    for (k, bits), counts in sorted(groups.items()):
        if k not in seen['point'] or k not in seen['unit']:
            continue
        # For example, Keen Conveyance has orders in the DEM but no entry
        # in the base behavior table. Keep the definition columns unknown.
        flags = int(behavior[k][0]) if k in behavior else None
        modes = ['—' if flags is None else int(bool(flags & bit)) for bit in (16, 8)]
        result.append([k, inventory[k]['名称'], *modes,
                       int(bool(bits & 2)), int(bool(bits & 4)), *(counts[f] for f in ORDER_FIELDS),
                       examples.get((k, bits, 'point'), '—'), examples.get((k, bits, 'unit'), '—')])
    return result


def check(mid, inputs, expected, checks, tables):
    rows = inputs['usage']
    totals, per_key = Counter(), Counter()
    for row in rows:
        if (row['total'] != row['point'] + row['unit'] + row['other'] + row['missing']
                or row['raw'] != row['point'] + row['unit']
                or not 0 <= row['self'] <= row['bound'] <= row['unit']):
            raise ValueError(f"{mid} unmatched orders for {row['key']} with upgrade flags {row['bits']}")
        totals.update({field: row[field] for field in ORDER_FIELDS})
        per_key[row['key']] += row['total']
    if totals['total'] != expected or any(
            int(checks[mid, k]['施放']) != total for k, total in per_key.items()):
        raise ValueError(f'{mid} inconsistent cast totals by upgrade')
    for order in inputs['delayed']:
        tables.rows['delayed'].append([mid, *order])
    return rows, totals
