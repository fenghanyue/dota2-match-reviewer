"""Match 9165034472. Verify shadow_demon against the captured observations."""


def verify(replay):
    events = replay["events"]
    upgrades = replay["skillUpgrades"]
    extra = replay["extraDamage"]
    assert replay["heroNames"][8] == "shadow_demon"
    assert sum(r[2] == 8 and r[3] == "special_bonus_attributes" for r in replay["skillUpgrades"]) == 7
    # Keep post-match records out of the playback feed. The time at the horn
    # belongs to normal events even if Clarity delivered it before the tick ended.
    assert any(e[:7] == [6940, 0, "damage", "shadow_demon", "invoker", None, 51]
               and e[12] == 1 for e in events)
    assert [8694, 58.467, 8, "shadow_demon_shadow_poison", 1] in upgrades
    assert not {"shadow_demon_shadow_poison_release", "shadow_demon_demonic_cleanse"} & {
        r[3] for r in upgrades
    }
    assert [7080, 4.633, 8, 4, None, 13, "dragon_knight", True, 1] in extra


def invalid(replay):
    return {**replay, "extraDamage": [r for r in replay["extraDamage"] if r[0] != 7080]}
