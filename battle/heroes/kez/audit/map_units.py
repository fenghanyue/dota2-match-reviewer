# Independent full-map evidence for kez_falcon_rush.
from map_units.records import Evidence, observe

KEY = 'kez_falcon_rush'
RANK = 30
STREAM = 'echoes'


def active(row):
    return row is not None


def check(case, out):
    mid, row, e = case.mid, case.current, case.fact
    if int(row['施放']) != e['casts'] or int(row['有时长飞行']) != e['paired']:
        raise ValueError(f'{mid} Falcon Rush cast or flight count')
    prior = case.previous
    out.add('echoes', [mid, e['casts'], e['shots'], e['particles'], e['unique'],
                   prior.get('有时长飞行', ''), e['paired'], e['creeps'], e['buffs'], e['aims'],
                   e['near'], e['max'], e['damage'], len(e['gaps'])])
    for tick, ms, particle, reason in e['gaps']:
        out.add('gaps', [mid, KEY, tick, ms, particle, reason, ''])


def self_test():
    e = dict(casts=1, shots=2, particles=3, unique=1, paired=2, creeps=1, buffs=2, aims=3, near=1,
             max=1, damage=5, gaps=[[2, 67, 11, 'missing']])
    case = Evidence('match', current={'施放': '1', '有时长飞行': '2'}, fact=e)
    assert active(case.current) and not active(None)
    out = observe(check, case)
    assert out.rows['echoes'] == [['match', 1, 2, 3, 1, '', 2, 1, 2, 3, 1, 1, 5, 1]]
    assert out.rows['gaps'] == [['match', KEY, 2, 67, 11, 'missing', '']]
    e['paired'] = 1
    try:
        observe(check, case)
    except ValueError:
        return
    raise AssertionError('Mismatched Falcon Rush flight count accepted')
