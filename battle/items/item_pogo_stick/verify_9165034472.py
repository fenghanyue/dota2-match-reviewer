"""Match 9165034472. Verify item_pogo_stick against the captured observations."""


def verify(replay):
    frames = replay["frames"]
    fog_frame = next(f for f in frames if f[0] == 37185)
    sniper = fog_frame[2][7]
    assert sniper[18][0][3] == ["pogo_stick", "enhancement_alert"]
    assert "pogo_stick" in set(replay["itemKeys"])


def invalid(replay):
    return {**replay, "itemKeys": [k for k in replay["itemKeys"] if k != "pogo_stick"]}
