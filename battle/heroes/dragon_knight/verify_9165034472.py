"""Match 9165034472. Verify dragon_knight against the captured observations."""


def verify(replay):
    upgrades = replay["skillUpgrades"]
    assert replay["heroNames"][4] == "dragon_knight"
    assert sum(r[2] == 4 and r[3] == "special_bonus_attributes" for r in replay["skillUpgrades"]) == 7
    assert "dragon_knight_fireball" not in {r[3] for r in upgrades}


def invalid(replay):
    return {**replay, "skillUpgrades": [*replay["skillUpgrades"], [0, 0, 4, "dragon_knight_fireball", 1]]}
