# Independent full-map evidence for arc_warden_spark_wraith.
from map_units.records import Evidence, observe

KEY = 'arc_warden_spark_wraith'
RANK = 20
SPECIAL = True


def check(case, out):
    if case.fact is None:
        return
    mid, k, t, q, targets = case.mid, KEY, case.fact, case.shots, case.targets
    if t['seen'] != t['paired'] + len(t['missing']):
        raise ValueError(f'{mid} {k} inconsistent projectile sample')
    prior = case.previous
    out.add('bounces', [mid, k, t.get('level', ''), t['first'], t['seen'], t['before'],
                    prior.get('有时长飞行', ''), t['paired'], t['creeps'], t['bound'], t['hits'],
                    t['maxTime'], t['maxPosition'], sum(q['damage'][k]), q['damage'][k][1],
                    len(t['missing'])])
    for tick, ms, handle in t['missing']:
        if (tick, ms, handle) not in targets:
            out.add('gaps', [mid, k, tick, ms, handle, '未配对的发射', ''])


def self_test():
    mark = (8, 456, 733)
    fact = dict(first=367, seen=2, before=1, paired=1, creeps=1, bound=0, hits=1,
                maxTime=33, maxPosition=1, missing=[list(mark)])
    case = Evidence('match', fact=fact, shots={'damage': {KEY: [1, 2]}})
    result = observe(check, case)
    assert result.rows['bounces'] == [['match', KEY, '', 367, 2, 1, '', 1, 1, 0, 1, 33, 1, 3, 2, 1]]
    assert result.rows['gaps'] == [['match', KEY, *mark, '未配对的发射', '']]
    case.targets.add(mark)
    assert not observe(check, case).rows['gaps']
    fact['paired'] = 2
    try:
        observe(check, case)
    except ValueError:
        return
    raise AssertionError(KEY + ' incorrect pair count accepted')
