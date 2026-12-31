# Independent full-map evidence for monkey_king_boundless_strike.
from map_units.records import Evidence, observe

KEY = 'monkey_king_boundless_strike'
RANK = 10
STREAM = 'strikes'
STRIKE_COLUMNS = '到达帧 施法者 偷取 魔晶 指令帧 施放毫秒 落棍毫秒 点击距离 点击方向偏差度 之前同向指令帧 之前偏差度 实测长度 特效半宽 显示半宽 两端最大偏差 起点朝向差度 接触特效 中心超出半宽 最多超出'


def on_aim(case, out):
    mid, k, row, facts = case.mid, KEY, case.current, case.fact
    if len(facts) != int(row['施放']) or row['施放'] != row['点地候选']:
        raise ValueError(f'{mid} strike or order count mismatch')
    for fact in facts:
        out.add('strikes', [mid, *fact])
        info = dict(zip(STRIKE_COLUMNS.split(), fact, strict=True))
        if (float(info['点击方向偏差度']) > 1 and not info['之前同向指令帧']
                and float(info['起点朝向差度']) > 1):
            out.add('gaps', [mid, k, info['到达帧'], info['施放毫秒'], info['施法者'],
                         '落棍特效方向与起点朝向及点击均有出入',
                         f"点击偏差 {info['点击方向偏差度']}°，起点朝向偏差 {info['起点朝向差度']}°"])


def self_test():
    facts = [dict.fromkeys(STRIKE_COLUMNS.split(), 0)]
    fact = facts[0]
    fact.update(点击方向偏差度=1.001, 起点朝向差度=1.001)
    case = Evidence('match', current={'施放': '1', '点地候选': '1'})
    for clicked, previous, expected in [(1.001, 0, 1), (1, 0, 0), (1.001, 3, 0)]:
        fact.update(点击方向偏差度=clicked, 之前同向指令帧=previous)
        case.fact = [list(fact.values())]
        rows = observe(on_aim, case).rows
        assert rows['strikes'] == [['match', *fact.values()]]
        assert len(rows['gaps']) == expected
    case.fact = []
    try:
        observe(on_aim, case)
    except ValueError:
        return
    raise AssertionError('Missing strike accepted')
