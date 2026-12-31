"""Check the accounting identities of an exported one-match diagnostic."""
from math import isclose, isfinite


def require(ok, reason):
    if not ok:
        raise ValueError(reason)


def validate(data, manifests):
    elapsed = data['elapsedMs']
    require(isfinite(elapsed) and elapsed > 0, 'invalid export duration')
    require(data['peakKiB'] is None or data['peakKiB'] > 0, 'invalid process peak')
    for key in ('observed', 'active', 'inactive', 'installed', 'executed'):
        require(sorted(set(data[key])) == data[key], 'duplicate or unsorted ' + key)
    active, inactive = set(data['active']), set(data['inactive'])
    require(active == set(data['executed']) | set(data['installed']), 'activation mismatch')
    require(active <= set(data['observed']) <= manifests, 'unregistered observations')
    require(not active & inactive and active | inactive == manifests, 'incomplete registration')
    for group in ('modules', 'owners'):
        unique = set()
        for entry in data[group]:
            name = entry['name']
            require(name and name not in unique, 'duplicate counter ' + name)
            unique.add(name)
            require(type(entry['calls']) is int and entry['calls'] > 0, 'invalid calls ' + name)
            require(type(entry['events']) is int and entry['events'] >= 0, 'invalid events ' + name)
            require(0 <= entry['selfMs'] <= entry['totalMs'] and isfinite(entry['totalMs']),
                    'invalid timing ' + name)
            require(isclose(entry['share'], entry['selfMs'] / elapsed, rel_tol=1e-12),
                    'invalid share ' + name)
    modules = {row['name']: row for row in data['modules']}
    require(isclose(modules['export']['totalMs'], elapsed, rel_tol=1e-12), 'export scope mismatch')
    require(isclose(sum(row['selfMs'] for row in modules.values()), elapsed, rel_tol=1e-12),
            'time counted twice or missing')
    reported = set()
    for row in data['owners']:
        name = row['name']
        kind, source = name.split('.', 1)
        if kind != 'event':
            require(source in active, 'counter for an inactive source ' + name)
            reported.add(source)
        parts = [r for k, r in modules.items() if k.startswith(name + '.')]
        require(isclose(sum(r['selfMs'] for r in parts), row['selfMs'], rel_tol=1e-12),
                'source self time mismatch ' + name)
        for k in ('events', 'calls'):
            require(sum(r[k] for r in parts) == row[k], 'source ' + k + ' mismatch ' + name)
    require(reported == active, 'missing source counters')
