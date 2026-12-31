"""Match 9165034472. Verify item_gunpowder_gauntlets against the captured observations."""


def verify(replay):
    frames = replay["frames"]
    fog_frame = next(f for f in frames if f[0] == 37185)
    sniper = fog_frame[2][7]
    assert sniper[19] == ["gunpowder_gauntlets", "enhancement_alert"]
    assert "gunpowder_gauntlets" in set(replay["itemKeys"])


def invalid(replay):
    return {**replay, "itemKeys": [k for k in replay["itemKeys"] if k != "gunpowder_gauntlets"]}
