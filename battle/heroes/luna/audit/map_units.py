# Independent full-map evidence for luna_moon_glaive.
from map_units.records import Evidence, observe

KEY = 'luna_moon_glaive'
RANK = 1
EFFECT = True


def check(case, out):
    counts = case.proof['targets']
    out.part('matches', 13, [counts['glaives'], counts['bounces']])
    out.part('projectiles', 15, [case.shots['moon']])
    out.part('projectiles', 17, [case.shots['damage'][KEY][1]])


def self_test():
    case = Evidence('match', proof={'targets': {'glaives': 21, 'bounces': 5}},
                    shots={'moon': 7, 'damage': {KEY: [11, 35]}})
    assert observe(check, case).parts == [
        ('matches', 13, [21, 5]), ('projectiles', 15, [7]), ('projectiles', 17, [35])]
    case.shots['damage'][KEY] = [35]
    try:
        observe(check, case)
    except IndexError:
        return
    raise AssertionError(KEY + ' incomplete damage record accepted')
