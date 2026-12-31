"""Match 9165034472. Verify item_enhancement_alert against the captured observations."""


def verify(replay):
    assert "enhancement_alert" in set(replay["itemKeys"])


def invalid(replay):
    return {**replay, "itemKeys": [k for k in replay["itemKeys"] if k != "enhancement_alert"]}
