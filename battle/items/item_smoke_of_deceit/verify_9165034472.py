"""Match 9165034472. Verify item_smoke_of_deceit against the captured observations."""


def verify(replay):
    purchases = replay["purchases"]
    assert sum(r[3] == "smoke_of_deceit" for r in replay["purchases"]) == 10


def invalid(replay):
    rows = replay["purchases"].copy()
    index = next(i for i, row in enumerate(rows) if row[3] == "smoke_of_deceit")
    rows[index] = [*rows[index][:3], "wrong_key"]
    return {**replay, "purchases": rows}
