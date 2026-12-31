"""Clockwerk. Check the two new targets and hook classifications after 62d056ec."""

HOOK = "rattletrap_hookshot"
BUMP, ARRIVAL = 1 << 22, 1 << 23
EXTRA = [
    (1196233, HOOK, 7, -1, 15, 16600, 16457, 42808, 7717499, 82, 0, 7, 4194816, -1),
    (1843734, HOOK, 7, -1, 10, 16567, 11188, 62234, 9423227, 241, 0, 7, 4194816, -1),
]
CONTACTS = [
    (661333, 2), (779700, 2), (1054400, 4), (1120967, 0),
    (1196233, -1), (1196233, 0), (1285300, 4), (1557567, 0),
    (1685967, 0), (1741500, 3), (1843734, -1), (1843967, 4),
    (2036167, 3), (2243867, 0), (2377067, 0), (2411767, 4), (2566800, 2),
]
TARGETS = {("9165149911", "hits")}


def check(match, field, original, revised, data):
    assert (match, field) == ("9165149911", "hits")
    assert data["roster"][7] == "rattletrap"
    assert (len(original), len(revised)) == (273, 275)
    hooks = [r for r in revised if r[1] == HOOK]
    assert [(r[0], r[3]) for r in hooks] == CONTACTS
    assert [r for r in hooks if r[3] == -1] == EXTRA
    recovered = []
    for hit in revised:
        if hit[1] != HOOK:
            recovered.append(hit)
            continue
        assert hit[2] == hit[11] == 7
        marker = BUMP if hit[0] in (1196233, 1843734) else ARRIVAL
        assert hit[12] == (512 if hit[0] < 2036167 else 514) | marker
        if hit[3] != -1:
            recovered.append((*hit[:12], hit[12] ^ marker, hit[13]))
    assert recovered == original
    return "hits[12]=15,+hits=2"
