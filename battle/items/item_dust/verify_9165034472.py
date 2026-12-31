"""Match 9165034472. Verify item_dust against the captured observations."""


def verify(replay):
    purchases = replay["purchases"]
    assert sum(r[3] == "dust" for r in replay["purchases"]) == 4


def invalid(replay):
    rows = replay["purchases"].copy()
    index = next(i for i, row in enumerate(rows) if row[3] == "dust")
    rows[index] = [*rows[index][:3], "wrong_key"]
    return {**replay, "purchases": rows}
