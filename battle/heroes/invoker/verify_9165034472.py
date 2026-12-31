"""Match 9165034472. Verify invoker against the captured observations."""

from collections import Counter


# Use changes at or before the relevant tick. A team can lose vision between frames.
def state_at(changes, tick):
    return next(row[1:] for row in reversed(changes) if row[0] <= tick)


def verify(replay):
    frames = replay["frames"]
    events = replay["events"]
    agh = replay["aghChanges"]
    upgrades = replay["skillUpgrades"]
    assert replay["heroNames"][0] == "invoker"
    # Invoker selects Wex at tick 79452. Two later EMP pulls independently
    # verify the selection.
    assert replay["aghanimUpgrades"][0] == ["none", "wex"]
    assert [e[0] for e in events if e[2:6] == ["modifier_add", "invoker", "sniper", "modifier_invoker_emp_pull"]] == [82568, 83246]
    assert agh[0][1:] == [[79452, "none", "wex"]]
    for tick, slot, side, seen, now in [
        (79455, 0, 1, ["none", "none"], ["none", "wex"]),
    ]:
        hero = next(f[2][slot] for f in frames if f[0] == tick)
        assert state_at(agh[slot], hero[18][side][0]) == seen
        assert state_at(agh[slot], tick) == now
    ranks = Counter(r[3] for r in upgrades if r[2] == 0)
    assert {k: n for k, n in ranks.items() if not k.startswith("special_bonus_")} == {
        "invoker_quas": 8, "invoker_wex": 8, "invoker_exort": 8}
    assert len(ranks) == 7


def invalid(replay):
    rows = replay["aghChanges"].copy()
    rows[0] = [rows[0][0], [79451, "none", "wex"]]
    return {**replay, "aghChanges": rows}
