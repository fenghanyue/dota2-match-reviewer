"""Match 9165034472. Verify item_blink against the captured observations."""


def verify(replay):
    frames = replay["frames"]
    purchases = replay["purchases"]
    assert [30858, 797.233, 4, "blink"] in purchases
    assert next(f[1] for f in frames if "blink" in f[2][4][8][:6]) == 860.133


def invalid(replay):
    return {**replay, "purchases": [r for r in replay["purchases"] if r[0] != 30858]}
