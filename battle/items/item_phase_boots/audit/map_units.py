# Independent full-map evidence for item_phase_boots.
import re
from map_units.records import Evidence, observe

KEY = 'item_phase_boots'
RANK = 60
def check(case, out):
    mid, phase, bear = case.mid, case.current or {}, case.proof['bears']
    uses, ok = (int(phase.get(k, 0)) for k in ('专项目标', '专项符合'))
    reasons = phase.get('待查次数和首次毫秒', '—')
    cut = sum(map(int, re.findall(r'专项/终场截断×(\d+)@', reasons)))
    prior = case.previous.get('专项符合', '0') if case.original else ''
    out.part('items', 1, [uses, prior, ok, cut, uses - ok - cut, bear['uses'], bear['attached']])
    out.part('items', 20, [reasons])
    for clock in bear['gaps']:
        out.add('gaps', [mid, KEY, '', clock, '', '熊灵状态时段', ''])


def self_test():
    reason = '专项/终场截断×2@6100 专项/终场截断×1@7010'
    row = {'专项目标': '8', '专项符合': '4', '待查次数和首次毫秒': reason}
    case = Evidence('match', current=row, original=True, previous={'专项符合': '3'},
                    proof={'bears': dict(uses=3, attached=2, gaps=[6000])})
    result = observe(check, case)
    assert result.parts == [('items', 1, [8, '3', 4, 3, 1, 3, 2]), ('items', 20, [reason])]
    assert result.rows['gaps'] == [['match', KEY, '', 6000, '', '熊灵状态时段', '']]
    case.original = False
    assert observe(check, case).parts[0][2][1] == ''
    row['专项符合'] = 'invalid'
    try:
        observe(check, case)
    except ValueError:
        return
    raise AssertionError('Invalid phase count accepted')
