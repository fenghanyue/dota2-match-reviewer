"""Match 9165034472. Verify item_aghanims_shard against the captured observations."""


def verify(replay):
    for slot in (0, 4, 5, 8):
        assert replay["permanentBuffs"][slot] == [["aghanims_shard", 1]]
    assert [row[1] for row in replay["aghanimUpgrades"][1:]] == [
        "none", "none", "none", "active", "active", "none", "none", "active", "none"
    ]


def invalid(replay):
    values = replay["permanentBuffs"].copy()
    values[4] = [["aghanims_shard", 2]]
    return {**replay, "permanentBuffs": values}
