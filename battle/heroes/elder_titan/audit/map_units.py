# Independent full-map evidence for elder_titan_ancestral_spirit.
from map_units.records import Evidence, observe

KEY = 'elder_titan_ancestral_spirit'
RANK = 80
MAPPING = 'objects'


def active(row):
    return row is not None and int(row['施放']) != 0


def check(case, out):
    mid, k, o, check = case.mid, KEY, case.fact, case.current
    counted = o['ends'] + o['deaths'] + o['other'] + o['clipped'] + len(o['gaps'])
    if int(check['施放']) != o['uses'] or o['uses'] != counted:
        raise ValueError(f'{mid} {k} unaccounted uses')
    prior = case.previous
    out.add('objects', [mid, k, o['uses'], prior.get('区域', ''), check['区域'], check['有时长飞行'],
                    check['位移'], prior.get('专项符合', ''), check['专项符合'], o['heroHops'], o['self'],
                    o['other'], o['creepTargets'], o['copied'], o['shown'], o['starts'], o['ends'],
                    o['deaths'], o['clipped'], len(o['gaps'])])
    for tick, ms, reason in o['gaps']:
        out.add('gaps', [mid, k, tick, ms, '', reason, ''])


def self_test():
    record = {'施放': '1', '区域': '1', '有时长飞行': '2', '位移': '3', '专项符合': '1'}
    assert active(record) and not active({'施放': '0'}) and not active(None)
    fact = dict(uses=1, ends=0, deaths=1, other=0, clipped=0, gaps=[], heroHops=0, self=0,
                creepTargets=0, copied=0, shown=1, starts=1)
    case = Evidence('match', current=record, fact=fact)
    assert observe(check, case).rows['objects'] == [
        ['match', KEY, 1, '', '1', '2', '3', '', '1', 0, 0, 0, 0, 0, 1, 1, 0, 1, 0, 0]]
    fact.update(deaths=0, gaps=[[70, 800, 'missing']])
    assert observe(check, case).rows['gaps'] == [['match', KEY, 70, 800, '', 'missing', '']]
    fact['clipped'] = 1
    try:
        observe(check, case)
    except ValueError:
        return
    raise AssertionError(KEY + ' multiply counted end accepted')
