"""Match 9165034472. Verify windrunner against the captured observations."""


def verify(replay):
    upgrades = replay["skillUpgrades"]
    assert replay["heroNames"][1] == "windrunner"
    assert sum(r[2] == 1 and r[3] == "special_bonus_attributes" for r in replay["skillUpgrades"]) == 7
    assert "windrunner_focusfire_cancel" not in {r[3] for r in upgrades}


def invalid(replay):
    return {**replay, "skillUpgrades": [*replay["skillUpgrades"], [0, 0, 1, "windrunner_focusfire_cancel", 1]]}
