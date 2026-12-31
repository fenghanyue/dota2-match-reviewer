"""Match 9165034472. Verify juggernaut against the captured observations."""


def verify(replay):
    ult = replay["ultChanges"]
    upgrades = replay["skillUpgrades"]
    assert replay["heroNames"][2] == "juggernaut"
    assert sum(r[2] == 2 and r[3] == "special_bonus_attributes" for r in replay["skillUpgrades"]) == 7
    assert ult[2][:5] == [[6940, "unlearned"], [21300, "ready"], [22058, "cooldown"],
                          [25665, "ready"], [25860, "mana"]]
    assert [4386, -85.133, 2, "juggernaut_blade_fury", 1] in upgrades


def invalid(replay):
    tracks = replay["ultChanges"].copy()
    tracks[2] = [*tracks[2][:4], [25860, "ready"], *tracks[2][5:]]
    return {**replay, "ultChanges": tracks}
