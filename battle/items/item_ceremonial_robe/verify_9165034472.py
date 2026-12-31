"""Match 9165034472. Verify item_ceremonial_robe against the captured observations."""


def verify(replay):
    assert replay["summary"][2][13] == ["ceremonial_robe", "enhancement_alert"]


def invalid(replay):
    summary = replay["summary"].copy()
    summary[2] = [*summary[2][:13], None, *summary[2][14:]]
    return {**replay, "summary": summary}
