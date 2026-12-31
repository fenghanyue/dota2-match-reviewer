# Independent full-map evidence for item_tpscroll.
from map_units.records import Evidence, observe

KEY = 'item_tpscroll'
RANK = 1
EFFECT = False


def check(case, out):
    row = case.proof['teleport']
    out.part('matches', 26, [row['施放'], row['有引导'], row['起点差超过70毫秒'], row['终点差超过70毫秒']])


def self_test():
    row = {'施放': '3', '有引导': '2', '起点差超过70毫秒': '1', '终点差超过70毫秒': '0'}
    case = Evidence('match', proof={'teleport': row})
    assert observe(check, case).parts == [('matches', 26, ['3', '2', '1', '0'])]
    del row['起点差超过70毫秒']
    try:
        observe(check, case)
    except KeyError:
        return
    raise AssertionError('Missing start time comparison accepted')
