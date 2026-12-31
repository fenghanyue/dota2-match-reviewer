# Independent full-map evidence for huskar_life_break.
from map_units.records import Evidence, observe

KEY = 'huskar_life_break'
RANK = 40
MAPPING = 'connections'


def active(row):
    return row is not None and int(row['施放']) != 0


def check(case, out):
    mid, k, t, current = case.mid, KEY, case.fact, case.current
    if int(current['施放']) != t['casts'] or t['segments'] != t['shown'] + len(t['unseen']):
        raise ValueError(f'{mid} {k} connection coverage')
    out.add('connections', [mid, k, t['casts'], t['stolen'], t['bound'], len(t['misses']),
                        t['segments'], t['heroes'], t['units'], t['others'], t['switches'],
                        t['retargets'], t['overlap'], t['markers'], t['unitMarkers'], t['clipped'],
                        t['shown'], len(t['unseen']), t['checks'], t['slow'], current['专项符合'],
                        current['待查次数和首次毫秒']])
    for tick, ms, handle, reason in t['misses']:
        reason += case.notes.get((tick, handle, k), '')
        out.add('gaps', [mid, k, tick, ms, handle, '缺少持续连线', reason])
    for tick, ms, handle, unit in t['unseen']:
        out.add('gaps', [mid, k, tick, ms, handle, '连线取样时端点不可见', unit])


def self_test():
    row = {'施放': '1', '专项符合': '1', '待查次数和首次毫秒': '—'}
    assert active(row) and not active({'施放': '0'}) and not active(None)
    fact = dict(casts=1, stolen=0, bound=1, misses=[[10, 44, 9, 'no link']], segments=2,
                heroes=1, units=1, others=0, switches=0, retargets=0, overlap=0, markers=2,
                unitMarkers=1, clipped=0, shown=1, unseen=[[21, 52, 8, 'unit']], checks=12, slow=0)
    case = Evidence('match', current=row, fact=fact)
    case.notes = {(10, 9, KEY): ' blocked', (10, 8, KEY): ' another'}
    result = observe(check, case)
    assert result.rows['gaps'] == [['match', KEY, 10, 44, 9, '缺少持续连线', 'no link blocked'],
                                    ['match', KEY, 21, 52, 8, '连线取样时端点不可见', 'unit']]
    assert result.rows['connections'][0][6:10] == [2, 1, 1, 0]
    fact['shown'] = 2
    try:
        observe(check, case)
    except ValueError:
        return
    raise AssertionError(KEY + ' mismatched segment count accepted')
