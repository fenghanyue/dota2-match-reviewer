# Independent full-map evidence for item_sphere.
from map_units.records import Evidence, observe

KEY = 'item_sphere'
RANK = 50
STREAM = 'blocks'


def notes(case):
    return {(t, owner, key): '，同帧目标的林肯法球触发自身抵挡'
            for t, _, owner, key, _ in case.fact['near']}


def aggregate(cohort, ids, fields, tables):
    if sum(row[9] for row in tables['blocks'] if row[0] in ids) != int(fields[KEY]['自身抵挡']):
        raise ValueError(f'{cohort} independent item block count')


def check(case, out):
    mid, shield = case.mid, case.fact
    if (shield['particles'] != shield['heroes'] + shield['roshan'] + shield['others']
            or shield['others'] != len(shield['nonRoster'])
            or shield['heroes'] != shield['triggered'] + len(shield['unmatched'])
            or shield['eligible'] != shield['manual'] + shield['triggered'] + len(shield['unused'])
            or shield['triggered'] != shield['shown'] + len(shield['unshown'])):
        raise ValueError(f'{mid} inconsistent immunity effects, cooldowns or block markers')
    out.add('blocks', [mid, shield['particles'], shield['roshan'], shield['others'], shield['heroes'],
                   shield['changes'], shield['eligible'], shield['manual'], shield['activations'],
                   shield['triggered'], shield['shown'], shield['charges'], shield['leaps'],
                   len(shield['unmatched']), len(shield['unused']), len(shield['unshown'])])
    for tick, ms, owner, unit in shield['nonRoster']:
        out.add('gaps', [mid, KEY, tick, ms, owner, '非阵容单位的抵挡特效', unit])
    for tick, ms, owner, hero, count in shield['unmatched']:
        out.add('gaps', [mid, KEY, tick, ms, owner, '抵挡特效缺少唯一自身物品', f'{hero} 候选{count}'])
    for tick, ms, owner, item in shield['unused']:
        out.add('gaps', [mid, KEY, tick, ms, f'{owner}/{item}', '自身冷却缺少匹配特效', ''])
    for tick, ms, owner in shield['unshown']:
        out.add('gaps', [mid, KEY, tick, ms, owner, '抵挡取样时英雄不可见', ''])


def self_test():
    shield = dict(particles=2, heroes=1, roshan=1, others=0, nonRoster=[], unmatched=[], unused=[],
                  eligible=2, manual=1, triggered=1, shown=1, unshown=[], changes=3, activations=2,
                  charges=1, leaps=0, near=[[40, 600, 113, 'copied_spell', 0]])
    case = Evidence('match', fact=shield)
    assert notes(case) == {(40, 113, 'copied_spell'): '，同帧目标的林肯法球触发自身抵挡'}
    rows = observe(check, case).rows
    assert rows['blocks'] == [['match', 2, 1, 0, 1, 3, 2, 1, 2, 1, 1, 1, 0, 0, 0, 0]]
    aggregate('group', {'match'}, {KEY: {'自身抵挡': 1}}, rows)
    try:
        aggregate('group', {'other'}, {KEY: {'自身抵挡': 1}}, rows)
    except ValueError:
        pass
    else:
        raise AssertionError('Unrelated block counted for this group')
    for field in ['particles', 'others', 'heroes', 'eligible', 'shown']:
        shield[field] += 1
        try:
            observe(check, case)
        except ValueError:
            shield[field] -= 1
            continue
        raise AssertionError('Wrong block count accepted for ' + field)
