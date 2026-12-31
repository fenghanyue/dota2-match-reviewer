"""Match 9165034472. Verify item_recipe_bfury against the captured observations."""


def verify(replay):
    purchases = replay["purchases"]
    assert sum(r[3] == "recipe_bfury" for r in replay["purchases"]) == 2


def invalid(replay):
    rows = replay["purchases"].copy()
    index = next(i for i, row in enumerate(rows) if row[3] == "recipe_bfury")
    rows[index] = [*rows[index][:3], "wrong_key"]
    return {**replay, "purchases": rows}
