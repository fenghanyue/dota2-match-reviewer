"""Match 9165034472. Verify faceless_void against the captured observations."""


def verify(replay):
    assert replay["heroNames"][5] == "faceless_void"
    assert sum(r[2] == 5 and r[3] == "special_bonus_attributes" for r in replay["skillUpgrades"]) == 7


def invalid(replay):
    return {**replay, "skillUpgrades": [r for r in replay["skillUpgrades"] if r[2] != 5]}
