# Independent full-map evidence for hoodwink_acorn_shot.
from map_units.records import Evidence, observe

KEY = 'hoodwink_acorn_shot'
RANK = 1
EFFECT = True


def check(case, out):
    counts = case.proof['targets']
    out.part('matches', 15, [counts['acorns'], counts['acornTargets']])
    out.part('projectiles', 16, [case.shots['acorn']])
    out.part('projectiles', 18, [case.shots['damage'][KEY][1]])


def self_test():
    case = Evidence('match', proof={'targets': {'acorns': 21, 'acornTargets': 5}},
                    shots={'acorn': 7, 'damage': {KEY: [11, 35]}})
    assert observe(check, case).parts == [
        ('matches', 15, [21, 5]), ('projectiles', 16, [7]), ('projectiles', 18, [35])]
    case.shots['damage'][KEY] = [35]
    try:
        observe(check, case)
    except IndexError:
        return
    raise AssertionError(KEY + ' incomplete damage record accepted')
