"""Match 9165034472. Verify zuus against the captured observations."""


def verify(replay):
    events = replay["events"]
    upgrades = replay["skillUpgrades"]
    extra = replay["extraDamage"]
    assert replay["heroNames"][9] == "zuus"
    assert sum(r[2] == 9 and r[3] == "special_bonus_attributes" for r in replay["skillUpgrades"]) == 7
    kill = next(x for x in events if x[0] == 19058 and x[2] == "death")
    assert kill[3:7] == ["zuus", "windrunner", "zuus_lightning_bolt", 154]
    assert abs(kill[1] - 403.9) < 0.05
    assert "zuus_cloud" not in {r[3] for r in upgrades}
    assert extra[:2] == [[6922, -0.6, 9, 0, "zuus_static_field", 17, "zuus", False, 0],
                         [6922, -0.6, 9, 0, "zuus_lightning_bolt", 100, "zuus", False, 0]]


def invalid(replay):
    return {**replay, "extraDamage": replay["extraDamage"][1:]}
