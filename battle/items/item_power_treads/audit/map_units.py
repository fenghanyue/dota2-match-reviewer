# Independent full-map evidence for item_power_treads.
from map_units.records import Evidence, observe

KEY = 'item_power_treads'
RANK = 70
def check(case, out):
    mid, b = case.mid, case.proof['boots']
    out.part('items', 8, [
        b['uses'], b['events'], b['packets'], b['multiple'], b['rapid'], b['observed'], b['rotations'],
        b['matched'], b['netZero'], b['shifted'], len(b['gaps']), sum(abs(n) for _, n in b['unpaired'])])
    for token, reason, *detail in b['gaps']:
        tick, unit = token.split('/', 1)
        out.add('gaps', [mid, KEY, tick, '', unit, reason, ' '.join(map(str, detail))])
    for token, count in b['unpaired']:
        tick, unit = token.split('/', 1)
        out.add('gaps', [mid, KEY, tick, '', unit, '日志次数减导出次数', count])


def self_test():
    changes = dict(uses=10, events=8, packets=7, multiple=1, rapid=2, observed=6, rotations=4,
                   matched=3, netZero=2, shifted=1, gaps=[['30/100', 'missing', 1, 'unit']],
                   unpaired=[['31/101', -3], ['32/102', 2]])
    case = Evidence('match', proof={'boots': changes})
    out = observe(check, case)
    assert out.parts == [('items', 8, [10, 8, 7, 1, 2, 6, 4, 3, 2, 1, 1, 5])]
    assert out.rows['gaps'] == [
        ['match', KEY, '30', '', '100', 'missing', '1 unit'],
        ['match', KEY, '31', '', '101', '日志次数减导出次数', -3],
        ['match', KEY, '32', '', '102', '日志次数减导出次数', 2]]
    changes['unpaired'] = [['bad-token', 1]]
    try:
        observe(check, case)
    except ValueError:
        return
    raise AssertionError('Missing unit token accepted')
