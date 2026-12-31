"""Match 9165034472. Verify item_ultimate_scepter against the captured observations."""

# Use changes at or before the relevant tick. A team can lose vision between frames.
def state_at(changes, tick):
    return next(row[1:] for row in reversed(changes) if row[0] <= tick)


def verify(replay):
    frames = replay["frames"]
    agh = replay["aghChanges"]
    assert "ultimate_scepter" in replay["summary"][4][12]  # carried, not consumed
    assert [i for i, row in enumerate(replay["summary"]) if "ultimate_scepter" in row[12][:6]] == [3, 4, 7, 8, 9]
    assert [row[0] for row in replay["aghanimUpgrades"]] == [
        "none", "none", "none", "active", "active", "none", "none", "active", "active", "active"
    ]
    assert agh[9][1:] == [[47986, "active", "none"], [84176, "none", "none"], [84824, "active", "none"]]
    for tick, slot, side, seen, now in [
        (39330, 7, 0, ["none", "none"], ["active", "none"]),
        (84180, 9, 0, ["active", "none"], ["none", "none"]),
    ]:
        hero = next(f[2][slot] for f in frames if f[0] == tick)
        assert state_at(agh[slot], hero[18][side][0]) == seen
        assert state_at(agh[slot], tick) == now


def invalid(replay):
    rows = replay["aghChanges"].copy()
    rows[9] = [*rows[9][:-1], [84825, "active", "none"]]
    return {**replay, "aghChanges": rows}
