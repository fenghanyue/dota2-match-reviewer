"""Match 9165034472. Verify techies against the captured observations."""

# Use changes at or before the relevant tick. A team can lose vision between frames.
def state_at(changes, tick):
    return next(row[1:] for row in reversed(changes) if row[0] <= tick)


def verify(replay):
    frames = replay["frames"]
    ult = replay["ultChanges"]
    upgrades = replay["skillUpgrades"]
    assert replay["heroNames"][3] == "techies"
    assert sum(r[2] == 3 and r[3] == "special_bonus_attributes" for r in replay["skillUpgrades"]) == 7
    # Techies has zero charges even though the short cast cooldown has ended.
    assert ["techies_land_mines", 1, 0] in next(f[2][3][9] for f in frames if f[0] == 22470)
    assert state_at(ult[3], 22470) == ["cooldown"]
    assert "techies_reactive_tazer_stop" not in {r[3] for r in upgrades}


def invalid(replay):
    return {**replay, "skillUpgrades": [*replay["skillUpgrades"], [0, 0, 3, "techies_reactive_tazer_stop", 1]]}
