"""Match 9165034472. Verify sniper against the captured observations."""


def verify(replay):
    frames = replay["frames"]
    assert replay["heroNames"][7] == "sniper"
    assert sum(r[2] == 7 and r[3] == "special_bonus_attributes" for r in replay["skillUpgrades"]) == 7
    # A real hidden equipment change: the Radiant team only saw Sniper's Pogo
    # Stick, while the full replay already shows Gunpowder Gauntlets.
    fog_frame = next(f for f in frames if f[0] == 37185)
    sniper = fog_frame[2][7]
    assert sniper[7] & 5 == 4
    assert sniper[18][0][0] == 35869


def invalid(replay):
    frames = replay["frames"].copy()
    i = next(i for i, row in enumerate(frames) if row[0] == 37185)
    players = frames[i][2].copy()
    players[7] = [*players[7][:7], 5, *players[7][8:]]
    frames[i] = [*frames[i][:2], players, *frames[i][3:]]
    return {**replay, "frames": frames}
