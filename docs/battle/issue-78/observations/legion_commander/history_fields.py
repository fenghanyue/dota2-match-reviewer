"""Legion Commander. Pin every center changed after b6e8703d."""

# time -> (former xy, new xy)
CENTERS = {
    53967: ((22421, 10999), (22424, 11009)),
    158633: ((22547, 9463), (22547, 9475)),
    258633: ((22634, 12819), (22634, 12818)),
    711667: ((15270, 21047), (15269, 21047)),
    1046700: ((16777, 19345), (16780, 19353)),
    1741167: ((23518, 15404), (23529, 15401)),
    2014700: ((14252, 14609), (14264, 14608)),
    2262900: ((17030, 17069), (17041, 17076)),
    2466500: ((13194, 17263), (13209, 17266)),
    2693633: ((10675, 11756), (10686, 11761)),
}
TARGETS = {("9165034472", "casts")}


def check(match, field, original, revised, data):
    assert (match, field) == ("9165034472", "casts")
    assert data["roster"][6] == "legion_commander"
    assert len(original) == len(revised) == 94
    changes = {}
    for old, cast in zip(original, revised):
        if old == cast:
            continue
        assert old[:13] == cast[:13] and old[15:] == cast[15:]
        assert cast[1:3] == ("legion_commander_overwhelming_odds", 6)
        assert cast[0] not in changes
        changes[cast[0]] = old[13:15], cast[13:15]
    assert changes == CENTERS
    # The 13d3fb0 instantaneous region includes ENTITY | PARTICLE | SIZE |
    # SPECIAL | INSTANT. Compare the raw particle center before rounding.
    regions = {}
    for row in data["regions"]:
        if row[2] < 0:
            continue
        source = data["casts"][row[2]]
        if source[0] not in CENTERS or source[1] != "legion_commander_overwhelming_odds":
            continue
        time = source[0]
        assert time not in regions
        assert source[2] == 6 and row[:2] == [time, time] and row[10] == time
        assert row[3] == 7094566 and row[6:10] == [600, 0, 15, 2063]
        regions[time] = tuple(int(value + .5) for value in row[4:6])
    assert regions == {time: pair[1] for time, pair in CENTERS.items()}
    return "casts[13]=8,casts[14]=9"
