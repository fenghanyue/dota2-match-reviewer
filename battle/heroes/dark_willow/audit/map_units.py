# Independent full-map evidence for dark_willow_bedlam.
from map_units.records import Evidence, observe

KEY = 'dark_willow_bedlam'
RANK = 10
def check(case, out):
    mid, flights, w = case.mid, case.current or {}, case.shots['wisps']
    if (w['seen'] != w['paired'] or w['paired'] != int(flights.get('有时长飞行', 0))
            or w['paired'] != int(flights.get('按时可查飞行', 0))):
        raise ValueError(f'{mid} Bedlam flights differ from raw launches')
    for fact in w['removed']:
        out.add('wisps', [mid, *fact])
    out.part('projectiles', 19, [w['seen'], w['creeps'], len(w['removed'])])


def self_test():
    w = dict(seen=1, paired=1, creeps=1, removed=[[21, 0, 3, 4, 10, 11, 0, 0, 50, 1, 1, 'p']])
    case = Evidence('match', current={'有时长飞行': '1', '按时可查飞行': '1'}, shots={'wisps': w})
    out = observe(check, case)
    assert out.rows['wisps'] == [['match', *w['removed'][0]]]
    assert out.parts == [('projectiles', 19, [1, 1, 1])]
    case.current['按时可查飞行'] = '0'
    try:
        observe(check, case)
    except ValueError:
        return
    raise AssertionError('Missing Bedlam flight accepted')
