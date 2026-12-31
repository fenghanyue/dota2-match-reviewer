"""Match 9165034472. Verify item_aegis against the captured observations."""


def verify(replay):
    frames = replay["frames"]
    # The hero landing the kill is different from the hero picking up each Aegis.
    assert replay["objectives"][1:4:2] == [
        [62610, 1855.667, "aegis", 4, "pickup"],
        [85532, 2619.734, "aegis", 2, "pickup"],
    ]
    for tick, _, kind, slot, _ in replay["objectives"]:
        if kind == "aegis":
            possession = next(f[0] for f in frames if "aegis" in f[2][slot][8])
            assert tick <= possession < tick + 15


def invalid(replay):
    # Changing just the pickup tick breaks the original evidence.
    records = replay["objectives"].copy()
    records[1] = [records[1][0] + 1, *records[1][1:]]
    return {**replay, "objectives": records}
