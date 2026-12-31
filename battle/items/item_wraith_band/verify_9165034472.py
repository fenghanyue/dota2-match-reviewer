"""Match 9165034472. Verify item_wraith_band against the captured observations."""


def verify(replay):
    frames = replay["frames"]
    last_visible_while_hidden = []
    for frame in frames:
        windrunner = frame[2][1]
        if len(windrunner) < 19 or not windrunner[18][1]:
            continue
        hidden_snapshot = windrunner[18][1]
        if "wraith_band" in windrunner[8] and "wraith_band" not in hidden_snapshot[2]:
            assert windrunner[7] & 10 == 8
            assert hidden_snapshot[0] <= frame[0]
            last_visible_while_hidden.append((frame[0], frame[1], hidden_snapshot))
    assert last_visible_while_hidden, "lost-vision equipment regression"
    print("Observed +Wraith Band while hidden:", last_visible_while_hidden[0])


def invalid(replay):
    # Removing the last-visible inventory from the hidden interval must fail.
    frames = [row for row in replay["frames"] if "wraith_band" not in row[2][1][8]]
    return {**replay, "frames": frames}
