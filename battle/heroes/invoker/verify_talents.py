"""The localized Forged Spirit text uses the old armor field name."""


def verify(build, spec):
    key = "special_bonus_unique_invoker_forged_spirit_armor_reduction"
    raw = {"name": key, "special_values": [],
           "name_loc": "+{s:bonus_armor_removed}% 熔炉精灵护甲减少"}
    skill = {"special_values": [{"name": "armor_per_attack", "bonuses": [{"name": key, "value": 50}]}]}
    actual = build["talent"](raw, [skill], spec["fields"])
    assert actual == ["unique_invoker_forged_spirit_armor_reduction", "+50% 熔炉精灵护甲减少"]
    assert actual == spec["choices"][4]
    try:
        build["talent"](raw, [skill], {})
    except ValueError as exc:
        assert "bonus_armor_removed" in str(exc)
    else:
        raise AssertionError("Accepted the previous label without resolving the field")
